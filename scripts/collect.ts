import fs from "node:fs";
import path from "node:path";
import { execMetrics, rawBasisBps, usdToRawBigInt } from "../src/lib/basis";
import { fetchTokensMulti } from "../src/lib/coingecko";
import { CONFIG, USDC_DECIMALS, USDC_MINT } from "../src/lib/config";
import { fetchFinnhubMarketStatus, fetchFinnhubQuote } from "../src/lib/finnhub";
import { computeGrade, computeRiskFlags } from "../src/lib/grade";
import { fetchJupiterQuote } from "../src/lib/jupiter";
import { computeState, resolveLastCloseDate, sessionFor } from "../src/lib/market-state";
import { loadUniverseTokens } from "../src/lib/snapshot";
import { appendTapeRows } from "../src/lib/tape";
import type { ExcludedToken, Snapshot, Tape, TapeRow, TokenSnapshot } from "../src/lib/types";

function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

loadLocalEnv();

function readJsonOrDefault<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return fallback;
  return JSON.parse(raw) as T;
}

async function main() {
  const nowSec = Math.floor(Date.now() / 1000);
  const nowDate = new Date(nowSec * 1000);
  const dataDir = path.resolve(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const prevSnapshotPath = path.join(dataDir, "snapshot.json");
  const prevTapePath = path.join(dataDir, "tape.json");
  const prevSnapshot = readJsonOrDefault<Snapshot | null>(prevSnapshotPath, null);
  const prevTape = readJsonOrDefault<Tape>(prevTapePath, { v: 1, rows: [] });

  const universe = loadUniverseTokens();
  if (universe.length === 0) {
    throw new Error("data/universe.json is empty or missing");
  }

  // 1. Market status
  const fhStatus = await fetchFinnhubMarketStatus();
  const session = sessionFor(nowDate, fhStatus.isHoliday);

  // 2. CoinGecko tokens/multi
  const mints = Array.from(new Set(universe.map((u) => u.mint)));
  const cgTokens = await fetchTokensMulti(mints);
  const cgByMint = new Map(cgTokens.map((t) => [t.mint, t]));

  // 3. Finnhub quotes for verified/adjusted tickers
  const activeTickers = Array.from(
    new Set(
      universe
        .filter((u) => u.unitStatus !== "UNVERIFIED")
        .map((u) => u.ticker)
    )
  );
  const refQuotes = new Map<string, { price: number | null; quoteT: number | null; quoteAgeSec: number | null }>();

  for (const ticker of activeTickers) {
    try {
      const q = await fetchFinnhubQuote(ticker);
      refQuotes.set(ticker, q);
    } catch {
      refQuotes.set(ticker, { price: null, quoteT: null, quoteAgeSec: null });
    }
  }
  // Fresh from quote timestamps every run; never stuck on a carried value.
  const lastCloseDate = resolveLastCloseDate({
    session,
    now: nowDate,
    quoteTimesSec: Array.from(refQuotes.values()).map((q) => q.quoteT),
    previous: prevSnapshot?.market?.lastCloseDate ?? null,
  });

  // 4. Compute rawBasisBps and states
  const tokenSnapshots: Record<string, TokenSnapshot> = {};
  const excluded: ExcludedToken[] = [];
  const quotable: Array<{ tok: (typeof universe)[number]; pMid: number; decimals: number; pRef: number | null; reserveUsd: number }> = [];

  for (const tok of universe) {
    const cg = cgByMint.get(tok.mint);
    const pMid = cg?.pMid ?? null;
    const reserveUsd = cg?.reserveUsd ?? null;
    const vol24Usd = cg?.vol24Usd ?? null;
    const decimals = cg?.decimals ?? tok.decimals;
    const ref = refQuotes.get(tok.ticker);
    const pRef = ref?.price ?? null;
    const raw = rawBasisBps(pMid, pRef, tok.unitMultiplier);
    // Real age: seconds since the CoinGecko batch carrying this token was
    // fetched. Null when there is no token price at all.
    const tokenDataAgeSec =
      pMid !== null && cg?.fetchedAtSec
        ? Math.max(0, Math.floor(Date.now() / 1000) - cg.fetchedAtSec)
        : null;

    const { state, reason } = computeState({
      session,
      quoteAgeSec: ref?.quoteAgeSec ?? null,
      tokenDataAgeSec,
      unitStatus: tok.unitStatus,
      rawBasisBps: raw,
    });

    if (state === "EXCLUDED") {
      excluded.push({
        mint: tok.mint,
        symbol: tok.symbol,
        ticker: tok.ticker,
        issuerId: tok.issuerId,
        reason: reason ?? tok.unitNote,
        sourceUrl: tok.sourceUrl,
      });
    }

    const flags = computeRiskFlags({
      notionalUsd: CONFIG.refSize,
      reserveUsd,
      roundTripBps: null,
      state,
      pMid,
      smallestExecPrice: null,
      topPoolConcentrated: cg?.topPoolConcentrated,
      issuerControlledFeatures: tok.issuerControlledFeatures,
    });

    // Not quoted yet: neutral grade until/unless the top-K quote attempt runs.
    const { grade, reasons: gradeReasons } = computeGrade({
      state,
      unitStatus: tok.unitStatus,
      roundTripBps: null,
      routeOk: false,
      quoted: false,
      unitMultiplier: tok.unitMultiplier,
    });

    tokenSnapshots[tok.mint] = {
      mint: tok.mint,
      ticker: tok.ticker,
      symbol: tok.symbol,
      name: tok.name,
      issuerId: tok.issuerId,
      issuerName: tok.issuerName,
      unitStatus: tok.unitStatus,
      unitNote: tok.unitNote,
      unitMultiplier: tok.unitMultiplier,
      t: nowSec,
      state,
      reason,
      pMid,
      reserveUsd,
      vol24Usd,
      topPoolConcentrated: cg?.topPoolConcentrated,
      rawBasisBps: raw,
      exec: null,
      grade,
      gradeReasons,
      flags,
    };

    if ((state === "LIVE" || state === "INDICATIVE") && pMid !== null && pMid > 0 && decimals !== null) {
      quotable.push({ tok, pMid, decimals, pRef, reserveUsd: reserveUsd ?? 0 });
    }
  }

  // 5. Jupiter executable quotes at refSize for top K by reserve
  const topQuotable = quotable
    .sort((a, b) => b.reserveUsd - a.reserveUsd)
    .slice(0, CONFIG.topKCollectorQuotes);

  let quotesOk = 0;
  let quotesFailed = 0;

  for (const item of topQuotable) {
    const { tok, pMid, decimals, pRef } = item;
    const snap = tokenSnapshots[tok.mint];
    const usdcRaw = BigInt(CONFIG.refSize) * 10n ** BigInt(USDC_DECIMALS);
    const tokenRaw = usdToRawBigInt(CONFIG.refSize, pMid, decimals);
    const qSellTokens = Number(tokenRaw) / 10 ** decimals;

    const [buyQ, sellQ] = await Promise.all([
      fetchJupiterQuote(USDC_MINT, tok.mint, usdcRaw, decimals),
      fetchJupiterQuote(tok.mint, USDC_MINT, tokenRaw, USDC_DECIMALS),
    ]);

    const routeOk = buyQ.routeOk && sellQ.routeOk;
    if (routeOk) quotesOk++;
    else quotesFailed++;

    const metrics = execMetrics({
      notionalUsd: CONFIG.refSize,
      qBuyTokens: buyQ.routeOk ? buyQ.outUiAmount : null,
      qSellTokens,
      uSellUsd: sellQ.routeOk ? sellQ.outUiAmount : null,
      pRef,
      unitMultiplier: tok.unitMultiplier,
    });

    const routeDexes = Array.from(
      new Set([
        ...(buyQ.routeOk ? buyQ.routeDexes : []),
        ...(sellQ.routeOk ? sellQ.routeDexes : []),
      ])
    );

    const { grade, reasons: gradeReasons } = computeGrade({
      state: snap.state,
      unitStatus: tok.unitStatus,
      roundTripBps: metrics.roundTripBps,
      routeOk,
      quoted: true,
      unitMultiplier: tok.unitMultiplier,
    });

    const flags = computeRiskFlags({
      notionalUsd: CONFIG.refSize,
      reserveUsd: snap.reserveUsd,
      roundTripBps: metrics.roundTripBps,
      state: snap.state,
      pMid,
      smallestExecPrice: metrics.pBuy,
      topPoolConcentrated: snap.topPoolConcentrated,
      issuerControlledFeatures: tok.issuerControlledFeatures,
    });

    snap.exec = {
      n: CONFIG.refSize,
      buyCostBps: metrics.buyCostBps,
      sellProceedsBps: metrics.sellProceedsBps,
      roundTripBps: metrics.roundTripBps,
      routeOk,
      quoteT: Math.floor(Date.now() / 1000),
      priceImpactPct: buyQ.routeOk ? buyQ.priceImpactPct : null,
      routeDexes,
    };
    snap.grade = grade;
    snap.gradeReasons = gradeReasons;
    snap.flags = flags;
  }

  // 6. Tape & lastLive
  const liveTokens = Object.values(tokenSnapshots).filter((t) => t.state === "LIVE");
  let nextTape = prevTape;
  if (session === "regular" && liveTokens.length > 0) {
    const newRows: TapeRow[] = liveTokens
      .filter((t) => t.rawBasisBps !== null)
      .map((t) => ({
        t: nowSec,
        mint: t.mint,
        raw: t.rawBasisBps!,
        buy: t.exec?.buyCostBps ?? null,
        sell: t.exec?.sellProceedsBps ?? null,
      }));
    nextTape = appendTapeRows(prevTape, newRows);
  }

  const lastLive =
    session === "regular" && liveTokens.length >= 5
      ? { at: nowSec, tokens: tokenSnapshots }
      : prevSnapshot?.lastLive ?? null;

  const snapshot: Snapshot = {
    v: 1,
    updated: nowSec,
    market: {
      open: fhStatus.isOpen,
      session,
      lastCloseDate,
    },
    refSize: CONFIG.refSize,
    tokens: tokenSnapshots,
    excluded,
    lastLive,
  };

  fs.writeFileSync(prevSnapshotPath, JSON.stringify(snapshot, null, 2));
  fs.writeFileSync(prevTapePath, JSON.stringify(nextTape, null, 2));

  console.log(
    JSON.stringify({
      updated: nowSec,
      session,
      tokensTotal: Object.keys(tokenSnapshots).length,
      excludedCount: excluded.length,
      liveCount: liveTokens.length,
      quotesOk,
      quotesFailed,
      tapeRows: nextTape.rows.length,
    })
  );
}

main().catch((err) => {
  console.error("COLLECTOR_FATAL:", err);
  process.exit(1);
});
