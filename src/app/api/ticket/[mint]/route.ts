import { NextResponse } from "next/server";
import { z } from "zod";
import { execMetrics, rawBasisBps, snapshotBasisBps, usableDepth, usdToRawBigInt } from "@/lib/basis";
import { fetchTokensMulti } from "@/lib/coingecko";
import { CONFIG, LADDER_SIZES, TOLERANCE_OPTIONS, USDC_DECIMALS, USDC_MINT } from "@/lib/config";
import { fetchFinnhubMarketStatus, fetchFinnhubQuote } from "@/lib/finnhub";
import { computeGrade, computeRiskFlags } from "@/lib/grade";
import { fetchJupiterQuote } from "@/lib/jupiter";
import { computeState, resolveLastCloseDate, sessionFor } from "@/lib/market-state";
import { loadSnapshot, loadTape, loadUniverseTokens } from "@/lib/snapshot";
import { zscore } from "@/lib/tape";
import { bestVenueFromSnapshot } from "@/lib/ticket-snapshot";
import type { LadderPoint, TicketResponse } from "@/lib/types";

const QuerySchema = z.object({
  tol: z.coerce
    .number()
    .refine((v) => (TOLERANCE_OPTIONS as readonly number[]).includes(v))
    .default(CONFIG.toleranceBps),
});

const ticketCache = new Map<string, { expiresAt: number; data: TicketResponse }>();

export async function GET(
  req: Request,
  context: { params: Promise<{ mint: string }> }
) {
  const { mint } = await context.params;
  const url = new URL(req.url);
  const parsedQuery = QuerySchema.safeParse({ tol: url.searchParams.get("tol") ?? CONFIG.toleranceBps });
  const tol = parsedQuery.success ? parsedQuery.data.tol : CONFIG.toleranceBps;

  const cacheKey = `${mint}:${tol}`;
  const cached = ticketCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data);
  }

  const universe = loadUniverseTokens();
  const token = universe.find((t) => t.mint === mint);
  if (!token) {
    return NextResponse.json({ error: "Unknown token mint", code: "NOT_FOUND" }, { status: 404 });
  }

  const { snapshot } = await loadSnapshot();
  const snapRow = snapshot.tokens[mint];
  const tape = await loadTape();
  const notes: string[] = [];

  let pMid: number | null = snapRow?.pMid ?? null;
  let reserveUsd: number | null = snapRow?.reserveUsd ?? null;
  let vol24Usd: number | null = snapRow?.vol24Usd ?? null;
  let decimals: number | null = token.decimals ?? 8;
  let topPoolConcentrated = snapRow?.topPoolConcentrated ?? false;
  // Real age of the snapshot row carrying pMid; refreshed below if live.
  let tokenDataAgeSec: number | null =
    pMid !== null && snapRow ? Math.max(0, Math.floor(Date.now() / 1000) - snapRow.t) : null;

  // CoinGecko mid/reserve and Finnhub reference are independent: fetch in parallel.
  const cgPromise = process.env.COINGECKO_API_KEY
    ? fetchTokensMulti([mint]).catch(() => null)
    : Promise.resolve(null);
  const fhPromise =
    process.env.FINNHUB_API_KEY && token.unitStatus !== "UNVERIFIED"
      ? Promise.all([fetchFinnhubMarketStatus(), fetchFinnhubQuote(token.ticker)]).catch(() => null)
      : Promise.resolve(null);
  const [cg, fh] = await Promise.all([cgPromise, fhPromise]);

  if (cg?.[0]) {
        pMid = cg[0].pMid;
        reserveUsd = cg[0].reserveUsd;
        vol24Usd = cg[0].vol24Usd;
        decimals = cg[0].decimals ?? decimals;
        topPoolConcentrated = cg[0].topPoolConcentrated;
    tokenDataAgeSec = cg[0].fetchedAtSec
      ? Math.max(0, Math.floor(Date.now() / 1000) - cg[0].fetchedAtSec)
      : null;
  } else if (process.env.COINGECKO_API_KEY) {
    notes.push("CoinGecko live refresh unavailable; using latest snapshot mid/reserve.");
  }

  let pRef: number | null = null;
  let quoteAgeSec: number | null = null;
  let market = snapshot.market;

  if (fh) {
      const [fhStatus, fhQuote] = fh;
      const session = sessionFor(new Date(), fhStatus.isHoliday);
      market = {
        open: fhStatus.isOpen,
        session,
        lastCloseDate: resolveLastCloseDate({
          session,
          now: new Date(),
          quoteTimesSec: [fhQuote.quoteT],
          previous: snapshot.market.lastCloseDate,
        }),
      };
      pRef = fhQuote.price;
      quoteAgeSec = fhQuote.quoteAgeSec;
  } else if (process.env.FINNHUB_API_KEY && token.unitStatus !== "UNVERIFIED") {
    notes.push("Finnhub live quote unavailable; using snapshot state.");
  }
  if (pRef === null && pMid !== null && snapRow?.rawBasisBps !== null && snapRow?.rawBasisBps !== undefined) {
    // Corrected snapshot basis is multiplier-adjusted, so the implied
    // reference is the adjusted one; divide the multiplier back out.
    const correctedBps = snapshotBasisBps(
      snapRow.rawBasisBps,
      snapRow.unitMultiplier,
      token.unitMultiplier
    )!;
    const mult = token.unitMultiplier && token.unitMultiplier > 0 ? token.unitMultiplier : 1;
    pRef = pMid / (1 + correctedBps / 10000) / mult;
    quoteAgeSec = Math.max(0, Math.floor(Date.now() / 1000) - snapRow.t);
  }

  const rawGap =
    rawBasisBps(pMid, pRef, token.unitMultiplier) ??
    snapshotBasisBps(snapRow?.rawBasisBps, snapRow?.unitMultiplier, token.unitMultiplier);
  const { state, reason: stateReason } = computeState({
    session: market.session,
    quoteAgeSec,
    tokenDataAgeSec,
    unitStatus: token.unitStatus,
    rawBasisBps: rawGap,
  });

  const nowSec = Math.floor(Date.now() / 1000);
  const liveLadder =
    pMid !== null && pMid > 0 && decimals !== null && Boolean(process.env.JUPITER_API_KEY);
  const ladder: LadderPoint[] = [];

  if (liveLadder) {
    const points = await Promise.all(
      LADDER_SIZES.map(async (n): Promise<LadderPoint> => {
      const usdcRaw = BigInt(n) * 10n ** BigInt(USDC_DECIMALS);
      const tokenRaw = usdToRawBigInt(n, pMid!, decimals!);
      const qSellTokens = Number(tokenRaw) / 10 ** decimals!;

      const [buyQ, sellQ] = await Promise.all([
        fetchJupiterQuote(USDC_MINT, mint, usdcRaw, decimals!),
        fetchJupiterQuote(mint, USDC_MINT, tokenRaw, USDC_DECIMALS),
      ]);

      const routeOk = buyQ.routeOk && sellQ.routeOk;
      const quoteDoneSec = Math.floor(Date.now() / 1000);
      const metrics = execMetrics({
        notionalUsd: n,
        qBuyTokens: buyQ.routeOk ? buyQ.outUiAmount : null,
        qSellTokens,
        uSellUsd: sellQ.routeOk ? sellQ.outUiAmount : null,
        pRef,
        unitMultiplier: token.unitMultiplier,
      });

      return {
        n,
        routeOk,
        buyCostBps: metrics.buyCostBps,
        sellProceedsBps: metrics.sellProceedsBps,
        roundTripBps: metrics.roundTripBps,
        priceImpactPct: buyQ.routeOk ? buyQ.priceImpactPct : null,
        routeDexes: Array.from(
          new Set([...(buyQ.routeOk ? buyQ.routeDexes : []), ...(sellQ.routeOk ? sellQ.routeDexes : [])])
        ),
        quoteAgeSec: Math.max(0, Math.floor(Date.now() / 1000) - quoteDoneSec),
        note: routeOk ? undefined : "not executable via the aggregator right now",
      };
      })
    );
    ladder.push(...points);
  } else {
    for (const n of LADDER_SIZES) {
      const isRef = n === CONFIG.refSize && snapRow?.exec?.routeOk;
      ladder.push({
        n,
        routeOk: Boolean(isRef),
        buyCostBps: isRef ? snapRow!.exec!.buyCostBps : null,
        sellProceedsBps: isRef ? snapRow!.exec!.sellProceedsBps : null,
        roundTripBps: isRef ? snapRow!.exec!.roundTripBps : null,
        priceImpactPct: isRef ? snapRow!.exec!.priceImpactPct ?? null : null,
        routeDexes: isRef ? snapRow!.exec!.routeDexes ?? [] : [],
        quoteAgeSec: isRef ? Math.max(0, nowSec - snapRow!.exec!.quoteT) : null,
        note: isRef ? "From snapshot (ref size)" : "Live Jupiter quotes require JUPITER_API_KEY",
      });
    }
  }

  const depth = usableDepth(
    ladder.map((l) => ({ n: l.n, roundTripBps: l.routeOk ? l.roundTripBps : null })),
    tol
  );

  const refPoint = ladder.find((l) => l.n === CONFIG.refSize) ?? ladder[0];
  // Quoted only if live Jupiter quotes ran or the snapshot carries a
  // reference-size quote attempt for this token.
  const quoted = Boolean(process.env.JUPITER_API_KEY && pMid !== null && pMid > 0) || Boolean(snapRow?.exec);
  const { grade, reasons } = computeGrade({
    state,
    unitStatus: token.unitStatus,
    roundTripBps: refPoint?.roundTripBps ?? null,
    routeOk: Boolean(refPoint?.routeOk),
    quoted,
    unitMultiplier: token.unitMultiplier,
  });

  const flags = computeRiskFlags({
    notionalUsd: CONFIG.refSize,
    reserveUsd,
    roundTripBps: refPoint?.roundTripBps ?? null,
    state,
    pMid,
    smallestExecPrice: null,
    topPoolConcentrated,
    issuerControlledFeatures: token.issuerControlledFeatures,
  });

  const bestVenue = bestVenueFromSnapshot(snapshot, token.ticker);

  const tokenHistory = tape.rows.filter((r) => r.mint === mint).map((r) => r.raw);
  // No current gap -> no z-score; never score a fabricated 0. zscore()
  // itself returns z=null below MIN_ZSCORE_N rows.
  const zScore =
    rawGap === null
      ? { z: null, n: tokenHistory.length, label: "no current gap to score" }
      : zscore(tokenHistory, rawGap);

  const payload: TicketResponse = {
    token,
    state,
    stateReason,
    market,
    rawBasisBps: rawGap,
    reserveUsd,
    vol24Usd,
    ladder,
    usableDepth: depth,
    toleranceBps: tol,
    grade,
    reasons,
    flags,
    bestVenue,
    zScore,
    asOf: liveLadder ? nowSec : snapshot.updated,
    notes,
    source: liveLadder ? "live" : "snapshot",
    snapshotUpdated: snapshot.updated,
  };

  ticketCache.set(cacheKey, { expiresAt: Date.now() + 30_000, data: payload });
  return NextResponse.json(payload);
}
