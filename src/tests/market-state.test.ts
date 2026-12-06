import { describe, expect, it } from "vitest";
import { computeState } from "../lib/market-state";

describe("computeState (Test vector 3)", () => {
  it("reproduces every row of the state truth table", () => {
    expect(computeState({ session: "regular", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 40 }).state).toBe("LIVE");
    expect(computeState({ session: "regular", quoteAgeSec: 300, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 40 }).state).toBe("STALE");
    expect(computeState({ session: "regular", quoteAgeSec: 30, tokenDataAgeSec: 300, unitStatus: "VERIFIED", rawBasisBps: 40 }).state).toBe("STALE");
    expect(computeState({ session: "regular", quoteAgeSec: null, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 40 }).state).toBe("STALE");
    expect(computeState({ session: "closed", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 40 }).state).toBe("INDICATIVE");
    expect(computeState({ session: "holiday", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 40 }).state).toBe("INDICATIVE");
    expect(computeState({ session: "pre", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 40 }).state).toBe("INDICATIVE");
    expect(computeState({ session: "regular", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "UNVERIFIED", rawBasisBps: 40 }).state).toBe("EXCLUDED");
    expect(computeState({ session: "regular", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 650 }).state).toBe("EXCLUDED");
    expect(computeState({ session: "regular", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 500 }).state).toBe("LIVE");
    expect(computeState({ session: "closed", quoteAgeSec: 30, tokenDataAgeSec: 20, unitStatus: "VERIFIED", rawBasisBps: 650 }).state).toBe("INDICATIVE");
  });
});
