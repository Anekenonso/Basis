export function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

/**
 * Token-2022 scaledUiAmountConfig multiplier for a mint.
 *
 * Prices quoted per unscaled token unit (CoinGecko pool mid, Jupiter
 * raw-amount quotes) embed the multiplier: one unscaled unit represents
 * `multiplier` underlying shares (dividend reinvestment, splits). The
 * equity reference must therefore be scaled by the multiplier before any
 * gap is computed, otherwise e.g. TQQQx (multiplier 2.009) shows a
 * fictitious +10,283 bps gap and STRCx (1.111) a fictitious +1,224 bps.
 *
 * Structured value wins; otherwise parse `multiplier=<number>` out of the
 * audited unitNote in data/unit-status.json. Returns null when unknown.
 */
export function parseUnitMultiplier(
  unitNote: string | null | undefined,
  structured?: unknown
): number | null {
  const fromStructured =
    typeof structured === "number" && Number.isFinite(structured) && structured > 0
      ? structured
      : null;
  if (fromStructured !== null) return fromStructured;
  if (!unitNote) return null;
  const match = unitNote.match(/multiplier\s*=\s*([0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Equity reference price per unscaled token unit. */
export function adjustedReferencePrice(
  pRef: number | null,
  unitMultiplier: number | null | undefined
): number | null {
  if (pRef === null || pRef <= 0) return null;
  const mult =
    unitMultiplier !== null && unitMultiplier !== undefined && unitMultiplier > 0
      ? unitMultiplier
      : 1;
  return pRef * mult;
}

export function rawBasisBps(
  pMid: number | null,
  pRef: number | null,
  unitMultiplier?: number | null
): number | null {
  const pRefAdj = adjustedReferencePrice(pRef, unitMultiplier);
  if (pMid === null || pRefAdj === null || pMid <= 0) return null;
  return round4((pMid / pRefAdj - 1) * 10000);
}

/**
 * Basis stored in a snapshot row, corrected for multiplier adjustment.
 * Rows written before the adjustment carry no unitMultiplier and their
 * stored bps is unadjusted; divide the ratio by the multiplier. Rows
 * written after carry unitMultiplier and are returned unchanged.
 */
export function snapshotBasisBps(
  storedBps: number | null | undefined,
  storedUnitMultiplier: number | null | undefined,
  currentUnitMultiplier: number | null | undefined
): number | null {
  if (storedBps === null || storedBps === undefined) return null;
  if (storedUnitMultiplier !== null && storedUnitMultiplier !== undefined) {
    return storedBps;
  }
  const mult =
    currentUnitMultiplier && currentUnitMultiplier > 0 ? currentUnitMultiplier : 1;
  if (mult === 1) return storedBps;
  return round4(((1 + storedBps / 10000) / mult - 1) * 10000);
}

export interface ExecMetricsInput {
  notionalUsd: number;
  qBuyTokens: number | null;
  qSellTokens: number | null;
  uSellUsd: number | null;
  /** Unadjusted equity reference price; scaled by unitMultiplier inside. */
  pRef: number | null;
  unitMultiplier?: number | null;
}

export interface ExecMetricsResult {
  pBuy: number | null;
  pSell: number | null;
  buyCostBps: number | null;
  sellProceedsBps: number | null;
  roundTripBps: number | null;
}

export function execMetrics(input: ExecMetricsInput): ExecMetricsResult {
  const { notionalUsd, qBuyTokens, qSellTokens, uSellUsd } = input;
  const pRef = adjustedReferencePrice(input.pRef, input.unitMultiplier);
  const pBuy = qBuyTokens && qBuyTokens > 0 ? notionalUsd / qBuyTokens : null;
  const pSell = qSellTokens && qSellTokens > 0 && uSellUsd !== null && uSellUsd > 0 ? uSellUsd / qSellTokens : null;

  const buyCostBps = pBuy !== null && pRef !== null && pRef > 0 ? round4((pBuy / pRef - 1) * 10000) : null;
  const sellProceedsBps = pSell !== null && pRef !== null && pRef > 0 ? round4((pSell / pRef - 1) * 10000) : null;
  const roundTripBps = pBuy !== null && pSell !== null && pSell > 0 ? round4((pBuy / pSell - 1) * 10000) : null;

  return {
    pBuy: pBuy !== null ? round4(pBuy) : null,
    pSell: pSell !== null ? round4(pSell) : null,
    buyCostBps,
    sellProceedsBps,
    roundTripBps,
  };
}

export interface DepthStep {
  n: number;
  roundTripBps: number | null;
}

export function usableDepth(
  ladder: DepthStep[],
  toleranceBps: number
): { label: string; maxNotional: number | null } {
  const sorted = [...ladder].sort((a, b) => a.n - b.n);
  let lastPassing: number | null = null;

  for (const step of sorted) {
    if (step.roundTripBps === null || step.roundTripBps > toleranceBps) {
      break;
    }
    lastPassing = step.n;
  }

  if (lastPassing === null) {
    return { label: "none", maxNotional: null };
  }
  const largest = sorted[sorted.length - 1]?.n;
  if (largest !== undefined && lastPassing === largest) {
    return { label: `at least $${largest.toLocaleString("en-US")}`, maxNotional: largest };
  }
  return { label: `$${lastPassing.toLocaleString("en-US")}`, maxNotional: lastPassing };
}

export function usdToRawBigInt(usd: number, priceUsd: number, decimals: number): bigint {
  if (usd <= 0 || priceUsd <= 0) return 0n;
  const scaled = Math.round((usd / priceUsd) * 1e8);
  const factor = 10n ** BigInt(decimals);
  return (BigInt(scaled) * factor) / 100_000_000n;
}

export function rawToUiNumber(rawAmount: string | bigint, decimals: number): number {
  const raw = typeof rawAmount === "bigint" ? rawAmount : BigInt(rawAmount);
  const divisor = 10 ** decimals;
  return Number(raw) / divisor;
}
