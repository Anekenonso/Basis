import { describe, expect, it } from "vitest";
import { computeGrade } from "../lib/grade";

describe("computeGrade (Test vector 4)", () => {
  it("reproduces every row including 50/50.01 and 150/150.01 boundaries", () => {
    expect(computeGrade({ state: "LIVE", unitStatus: "VERIFIED", roundTripBps: 50, routeOk: true }).grade).toBe("A");
    expect(computeGrade({ state: "LIVE", unitStatus: "VERIFIED", roundTripBps: 50.01, routeOk: true }).grade).toBe("B");
    expect(computeGrade({ state: "LIVE", unitStatus: "ADJUSTED", roundTripBps: 40, routeOk: true }).grade).toBe("B");
    expect(computeGrade({ state: "LIVE", unitStatus: "VERIFIED", roundTripBps: 150, routeOk: true }).grade).toBe("B");
    expect(computeGrade({ state: "LIVE", unitStatus: "VERIFIED", roundTripBps: 150.01, routeOk: true }).grade).toBe("C");
    expect(computeGrade({ state: "INDICATIVE", unitStatus: "VERIFIED", roundTripBps: 20, routeOk: true }).grade).toBe("C");
    expect(computeGrade({ state: "STALE", unitStatus: "VERIFIED", roundTripBps: 20, routeOk: true }).grade).toBe("X");
    expect(computeGrade({ state: "LIVE", unitStatus: "VERIFIED", roundTripBps: null, routeOk: false }).grade).toBe("X");
  });
});
