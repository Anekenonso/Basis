import type { WalletExitRow } from "./types";

/**
 * Pure wallet math shared by the server scan and the client summary.
 * Kept free of RPC/snapshot imports so the client bundle stays clean.
 */

/**
 * Demo simulation constants. The configured demo wallet is a whale-scale
 * public wallet (multi-million-dollar positions), so quoting its real exit
 * mostly returns "not executable" and takes 20+ sequential quotes. The demo
 * therefore caps each position at a retail-scale mid value and quotes only a
 * handful of verified positions. This is labelled as a simulation everywhere
 * it surfaces; pasting the same address manually still runs the full,
 * uncapped scan.
 */
export const DEMO_CAP_USD_PER_POSITION = 2500;
export const DEMO_MAX_POSITIONS = 8;

/** Fraction of a position kept after capping its mid value at `capUsd`. */
export function capFraction(valueMidUsd: number | null, capUsd: number): number {
  if (valueMidUsd === null || !Number.isFinite(valueMidUsd) || valueMidUsd <= capUsd) return 1;
  return capUsd / valueMidUsd;
}

/** Apply a 0..1 fraction to a raw token amount without float overflow. */
export function scaleRawAmount(rawAmount: bigint, fraction: number): bigint {
  if (fraction >= 1) return rawAmount;
  if (fraction <= 0) return 0n;
  const SCALE = 1_000_000n;
  return (rawAmount * BigInt(Math.round(fraction * 1_000_000))) / SCALE;
}

export interface WalletSummary {
  /** Mid value of the sell slice across all quoted rows. */
  midTotalUsd: number;
  /** USDC the executable rows would clear. */
  clearableTotalUsd: number;
  /** Mid value of executable rows only (the base slippage is measured on). */
  executableMidUsd: number;
  /** executableMid - clearable; positive means exit costs vs mid. */
  slippageUsd: number;
  /** Weighted slippage vs mid in bps; null when nothing is executable. */
  slippageBps: number | null;
  executableCount: number;
  rowCount: number;
  /** Mid value sitting in rows with no executable route. */
  notExecutableMidUsd: number;
}

export function summarizeWalletRows(rows: WalletExitRow[]): WalletSummary {
  let midTotalUsd = 0;
  let clearableTotalUsd = 0;
  let executableMidUsd = 0;
  let notExecutableMidUsd = 0;
  let executableCount = 0;
  for (const r of rows) {
    const mid = r.valueMidUsd ?? 0;
    midTotalUsd += mid;
    if (r.routeOk && r.exitUsd !== null) {
      executableCount++;
      clearableTotalUsd += r.exitUsd;
      executableMidUsd += mid;
    } else {
      notExecutableMidUsd += mid;
    }
  }
  const slippageUsd = executableMidUsd - clearableTotalUsd;
  return {
    midTotalUsd,
    clearableTotalUsd,
    executableMidUsd,
    slippageUsd,
    slippageBps: executableMidUsd > 0 ? (slippageUsd / executableMidUsd) * 10000 : null,
    executableCount,
    rowCount: rows.length,
    notExecutableMidUsd,
  };
}

