export function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export function rawBasisBps(pMid: number | null, pRef: number | null): number | null {
  if (pMid === null || pRef === null || pMid <= 0 || pRef <= 0) return null;
  return round4((pMid / pRef - 1) * 10000);
}

export interface ExecMetricsInput {
  notionalUsd: number;
  qBuyTokens: number | null;
  qSellTokens: number | null;
  uSellUsd: number | null;
  pRef: number | null;
}

export interface ExecMetricsResult {
  pBuy: number | null;
  pSell: number | null;
  buyCostBps: number | null;
  sellProceedsBps: number | null;
  roundTripBps: number | null;
}

export function execMetrics(input: ExecMetricsInput): ExecMetricsResult {
  const { notionalUsd, qBuyTokens, qSellTokens, uSellUsd, pRef } = input;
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
