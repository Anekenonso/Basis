import { describe, expect, it } from "vitest";
import { capFraction, scaleRawAmount, summarizeWalletRows } from "../lib/wallet-summary";
import type { WalletExitRow } from "../lib/types";

function row(partial: Partial<WalletExitRow>): WalletExitRow {
  return {
    mint: "m",
    symbol: "NVDAx",
    ticker: "NVDA",
    issuerId: "xstocks",
    issuerName: "xStocks",
    qty: 1,
    rawAmount: "1",
    decimals: 8,
    valueMidUsd: null,
    exitUsd: null,
    exitGapBps: null,
    exitImpactBps: null,
    state: "INDICATIVE",
    grade: "C",
    flags: [],
    routeOk: false,
    ...partial,
  };
}

describe("demo cap math", () => {
  it("caps whale positions to the retail cap and leaves small ones untouched", () => {
    expect(capFraction(4_000_000, 2500)).toBeCloseTo(0.000625);
    expect(capFraction(2000, 2500)).toBe(1);
    expect(capFraction(null, 2500)).toBe(1);
    // $4.09M position capped to $2,500 keeps ~0.061% of the raw amount.
    const raw = 4_090_000_000_000n;
    const capped = scaleRawAmount(raw, capFraction(4_090_000, 2500));
    expect(Number(capped) / Number(raw)).toBeCloseTo(2500 / 4_090_000, 5);
    expect(scaleRawAmount(raw, 1)).toBe(raw);
    expect(scaleRawAmount(raw, 0)).toBe(0n);
  });
});

describe("wallet portfolio summary", () => {
  it("totals mid, clearable, and weighted slippage over executable rows only", () => {
    const s = summarizeWalletRows([
      row({ valueMidUsd: 2500, exitUsd: 2475, routeOk: true }),
      row({ valueMidUsd: 2500, exitUsd: 2500, routeOk: true }),
      row({ valueMidUsd: 2500, exitUsd: null, routeOk: false }),
    ]);
    expect(s.midTotalUsd).toBe(7500);
    expect(s.clearableTotalUsd).toBe(4975);
    expect(s.executableMidUsd).toBe(5000);
    expect(s.slippageUsd).toBe(25);
    expect(s.slippageBps).toBeCloseTo(50);
    expect(s.executableCount).toBe(2);
    expect(s.notExecutableMidUsd).toBe(2500);
  });

  it("reports null slippage when nothing is executable", () => {
    const s = summarizeWalletRows([row({ valueMidUsd: 100, routeOk: false })]);
    expect(s.slippageBps).toBeNull();
    expect(s.clearableTotalUsd).toBe(0);
  });
});
