import { describe, expect, it } from "vitest";
import { usableDepth } from "../lib/basis";

describe("usableDepth (Test vector 2)", () => {
  const ladder1 = [
    { n: 500, roundTripBps: 35 },
    { n: 2000, roundTripBps: 48 },
    { n: 10000, roundTripBps: 121.4575 },
    { n: 25000, roundTripBps: 210 },
    { n: 50000, roundTripBps: 430 },
  ];

  it("stops at first failure for T=100", () => {
    expect(usableDepth(ladder1, 100)).toEqual({ label: "$2,000", maxNotional: 2000 });
  });

  it("passes up to 10,000 for T=150", () => {
    expect(usableDepth(ladder1, 150)).toEqual({ label: "$10,000", maxNotional: 10000 });
  });

  it("returns none when smallest size fails (T=20)", () => {
    expect(usableDepth(ladder1, 20)).toEqual({ label: "none", maxNotional: null });
  });

  it("does not count later passing sizes after a failure", () => {
    const ladderGap = [
      { n: 500, roundTripBps: 35 },
      { n: 2000, roundTripBps: 160 },
      { n: 10000, roundTripBps: 90 },
    ];
    expect(usableDepth(ladderGap, 100)).toEqual({ label: "$500", maxNotional: 500 });
  });

  it("returns at least $50,000 when all sizes pass", () => {
    const ladderAll = [
      { n: 500, roundTripBps: 10 },
      { n: 2000, roundTripBps: 12 },
      { n: 10000, roundTripBps: 20 },
      { n: 25000, roundTripBps: 30 },
      { n: 50000, roundTripBps: 40 },
    ];
    expect(usableDepth(ladderAll, 100)).toEqual({ label: "at least $50,000", maxNotional: 50000 });
  });
});
