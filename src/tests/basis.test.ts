import { describe, expect, it } from "vitest";
import { execMetrics, rawBasisBps } from "../lib/basis";

describe("basis formulas (Test vector 1)", () => {
  it("reproduces all six quantities to 4 decimals", () => {
    const pRef = 400.0;
    const pMid = 401.2;
    const raw = rawBasisBps(pMid, pRef);
    const exec = execMetrics({
      notionalUsd: 10000,
      qBuyTokens: 24.8,
      qSellTokens: 24.8,
      uSellUsd: 9880,
      pRef,
    });

    expect(exec.pBuy).toBe(403.2258);
    expect(exec.pSell).toBe(398.3871);
    expect(raw).toBe(30.0);
    expect(exec.buyCostBps).toBe(80.6452);
    expect(exec.sellProceedsBps).toBe(-40.3226);
    expect(exec.roundTripBps).toBe(121.4575);
  });

  it("handles null or zero inputs cleanly", () => {
    expect(rawBasisBps(null, 100)).toBeNull();
    expect(rawBasisBps(100, null)).toBeNull();
    expect(rawBasisBps(100, 0)).toBeNull();
    const exec = execMetrics({
      notionalUsd: 10000,
      qBuyTokens: null,
      qSellTokens: 10,
      uSellUsd: null,
      pRef: 100,
    });
    expect(exec.pBuy).toBeNull();
    expect(exec.pSell).toBeNull();
    expect(exec.roundTripBps).toBeNull();
  });
});
