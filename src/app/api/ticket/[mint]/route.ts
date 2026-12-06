import { NextResponse } from "next/server";
import { z } from "zod";
import { execMetrics, rawBasisBps, usableDepth, usdToRawBigInt } from "@/lib/basis";
import { fetchTokensMulti } from "@/lib/coingecko";
import { CONFIG, LADDER_SIZES, TOLERANCE_OPTIONS, USDC_DECIMALS, USDC_MINT } from "@/lib/config";
import { fetchFinnhubMarketStatus, fetchFinnhubQuote } from "@/lib/finnhub";
import { computeGrade, computeRiskFlags } from "@/lib/grade";
import { fetchJupiterQuote } from "@/lib/jupiter";
import { computeState, sessionFor } from "@/lib/market-state";
import { loadSnapshot, loadTape, loadUniverseTokens } from "@/lib/snapshot";
import { zscore } from "@/lib/tape";
import type { BestVenueInfo, LadderPoint, TicketResponse } from "@/lib/types";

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
  let tokenDataAgeSec: number | null = pMid !== null ? 30 : null;

  if (process.env.COINGECKO_API_KEY) {
    try {
      const cg = await fetchTokensMulti([mint]);
      if (cg[0]) {
        pMid = cg[0].pMid;
        reserveUsd = cg[0].reserveUsd;
        vol24Usd = cg[0].vol24Usd;
        decimals = cg[0].decimals ?? decimals;
        topPoolConcentrated = cg[0].topPoolConcentrated;
        tokenDataAgeSec = 5;
      }
    } catch {
      notes.push("CoinGecko live refresh unavailable; using latest snapshot mid/reserve.");
    }
  }

  let pRef: number | null = null;
  let quoteAgeSec: number | null = null;
  let market = snapshot.market;

  if (process.env.FINNHUB_API_KEY && token.unitStatus !== "UNVERIFIED") {
    try {
      const [fhStatus, fhQuote] = await Promise.all([
        fetchFinnhubMarketStatus(),
        fetchFinnhubQuote(token.ticker),
      ]);
      const session = sessionFor(new Date(), fhStatus.isHoliday);
      market = { open: fhStatus.isOpen, session, lastCloseDate: snapshot.market.lastCloseDate };
      pRef = fhQuote.price;
      quoteAgeSec = fhQuote.quoteAgeSec;
    } catch {
      notes.push("Finnhub live quote unavailable; using snapshot state.");
    }
  } else if (pMid !== null && snapRow?.rawBasisBps !== null && snapRow?.rawBasisBps !== undefined) {
    pRef = pMid / (1 + snapRow.rawBasisBps / 10000);
    quoteAgeSec = 30;
  }

  const rawGap = rawBasisBps(pMid, pRef) ?? snapRow?.rawBasisBps ?? null;
  const { state, reason: stateReason } = computeState({
    session: market.session,
    quoteAgeSec,
    tokenDataAgeSec,
    unitStatus: token.unitStatus,
    rawBasisBps: rawGap,
  });

  const ladder: LadderPoint[] = [];
  const nowSec = Math.floor(Date.now() / 1000);

  if (pMid !== null && pMid > 0 && decimals !== null && process.env.JUPITER_API_KEY) {
    for (const n of LADDER_SIZES) {
      const usdcRaw = BigInt(n) * 10n ** BigInt(USDC_DECIMALS);
      const tokenRaw = usdToRawBigInt(n, pMid, decimals);
      const qSellTokens = Number(tokenRaw) / 10 ** decimals;

      const [buyQ, sellQ] = await Promise.all([
        fetchJupiterQuote(USDC_MINT, mint, usdcRaw, decimals),
        fetchJupiterQuote(mint, USDC_MINT, tokenRaw, USDC_DECIMALS),
      ]);

      const routeOk = buyQ.routeOk && sellQ.routeOk;
      const metrics = execMetrics({
        notionalUsd: n,
        qBuyTokens: buyQ.routeOk ? buyQ.outUiAmount : null,
        qSellTokens,
        uSellUsd: sellQ.routeOk ? sellQ.outUiAmount : null,
        pRef,
      });

      ladder.push({
        n,
        routeOk,
        buyCostBps: metrics.buyCostBps,
        sellProceedsBps: metrics.sellProceedsBps,
        roundTripBps: metrics.roundTripBps,
        priceImpactPct: buyQ.routeOk ? buyQ.priceImpactPct : null,
        routeDexes: Array.from(
          new Set([...(buyQ.routeOk ? buyQ.routeDexes : []), ...(sellQ.routeOk ? sellQ.routeDexes : [])])
        ),
        quoteAgeSec: 0,
        note: routeOk ? undefined : "not executable via the aggregator right now",
      });
    }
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
  const { grade, reasons } = computeGrade({
    state,
    unitStatus: token.unitStatus,
    roundTripBps: refPoint?.roundTripBps ?? null,
    routeOk: Boolean(refPoint?.routeOk),
  });

  const flags = computeRiskFlags({
    notionalUsd: CONFIG.refSize,
    reserveUsd,
    roundTripBps: refPoint?.roundTripBps ?? null,
    state,
    pMid,
    smallestExecPrice: null,
    topPoolConcentrated,
    issuerControlledFeatures: true,
  });

  // Best venue among peers of same underlying
  const peers = Object.values(snapshot.tokens)
    .filter((t) => t.ticker === token.ticker && t.state !== "EXCLUDED" && t.exec?.routeOk && t.exec.buyCostBps !== null)
    .sort((a, b) => (a.exec!.buyCostBps ?? 999999) - (b.exec!.buyCostBps ?? 999999));

  let bestVenue: BestVenueInfo | null = null;
  if (peers[0]) {
    const second = peers[1];
    bestVenue = {
      mint: peers[0].mint,
      symbol: peers[0].symbol,
      issuerId: peers[0].issuerId,
      issuerName: peers[0].issuerName,
      buyCostBps: peers[0].exec!.buyCostBps,
      marginBps:
        second && peers[0].exec!.buyCostBps !== null && second.exec!.buyCostBps !== null
          ? Math.round((second.exec!.buyCostBps - peers[0].exec!.buyCostBps) * 100) / 100
          : null,
      grade: peers[0].grade,
    };
  }

  const tokenHistory = tape.rows.filter((r) => r.mint === mint).map((r) => r.raw);
  const zScore = zscore(tokenHistory, rawGap ?? 0);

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
    asOf: nowSec,
    notes,
  };

  ticketCache.set(cacheKey, { expiresAt: Date.now() + 30_000, data: payload });
  return NextResponse.json(payload);
}
