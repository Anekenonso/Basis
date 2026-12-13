import { describe, expect, it } from "vitest";
import {
  adjustedReferencePrice,
  execMetrics,
  parseUnitMultiplier,
  rawBasisBps,
} from "../lib/basis";
import { resolveDataSource } from "../lib/config";
import { computeGrade } from "../lib/grade";
import { computeState, resolveLastCloseDate } from "../lib/market-state";
import { tapeUrlFor } from "../lib/snapshot";

describe("unit multiplier parsing", () => {
  it("parses multiplier from audited unitNote", () => {
    expect(
      parseUnitMultiplier(
        "1:1 underlying backing; Token-2022 scaledUiAmountConfig multiplier=2.008976295242212"
      )
    ).toBeCloseTo(2.008976295242212);
    expect(
      parseUnitMultiplier(
        "Quarantined: Token-2022 scaledUiAmountConfig multiplier=8 (split/ratio outlier)"
      )
    ).toBe(8);
    expect(parseUnitMultiplier("Pre-IPO/private asset; no public US reference")).toBeNull();
    expect(parseUnitMultiplier(null)).toBeNull();
    expect(parseUnitMultiplier("multiplier=0")).toBeNull();
  });

  it("structured multiplier wins over note text", () => {
    expect(parseUnitMultiplier("multiplier=2", 1.5)).toBe(1.5);
    expect(parseUnitMultiplier("multiplier=2", "junk")).toBe(2);
  });
});

describe("multiplier-adjusted basis (snapshot figures, 2026-12-12)", () => {
  it("TQQQx: +10,283 bps unadjusted becomes ~+96 bps adjusted", () => {
    const pMid = 93.1414490049;
    const pRef = pMid / (1 + 10283.4166 / 10000);
    expect(rawBasisBps(pMid, pRef)).toBeCloseTo(10283.4166, 3);
    const adjusted = rawBasisBps(pMid, pRef, 2.008976295242212);
    expect(adjusted).not.toBeNull();
    expect(adjusted!).toBeGreaterThan(90);
    expect(adjusted!).toBeLessThan(102);
  });

  it("STRCx: +1,224 bps unadjusted becomes ~+105 bps adjusted", () => {
    const pMid = 103.2202663449;
    const pRef = pMid / (1 + 1224.4744 / 10000);
    const adjusted = rawBasisBps(pMid, pRef, 1.1107874769543729);
    expect(adjusted!).toBeGreaterThan(100);
    expect(adjusted!).toBeLessThan(110);
  });

  it("SNDK: multiplier=1 outlier stays an outlier; 8x mints stay quarantined", () => {
    // sndkx has multiplier=1 but trades ~8.25x the reference: adjustment
    // must not rescue it, and off-hours quarantine must exclude it.
    const pMid = 705.9363581935;
    const pRef = pMid / (1 + 72478.8361 / 10000);
    const adjusted = rawBasisBps(pMid, pRef, 1);
    expect(adjusted!).toBeGreaterThan(70000);
    expect(
      computeState({
        session: "closed",
        quoteAgeSec: 99999,
        tokenDataAgeSec: 30,
        unitStatus: "VERIFIED",
        rawBasisBps: adjusted,
      }).state
    ).toBe("EXCLUDED");
    // sndkon (multiplier=8) still far from reference after adjustment.
    const ondoMid = 1298.8317771315;
    const ondoRef = ondoMid / (1 + 141750.4121 / 10000);
    expect(rawBasisBps(ondoMid, ondoRef, 8)!).toBeGreaterThan(500);
  });

  it("exec metrics compare against the adjusted reference", () => {
    const exec = execMetrics({
      notionalUsd: 10000,
      qBuyTokens: 100,
      qSellTokens: 100,
      uSellUsd: 9900,
      pRef: 50,
      unitMultiplier: 2,
    });
    // pBuy=100 vs adjusted ref 100 -> 0 bps; pSell=99 -> -100 bps.
    expect(exec.buyCostBps).toBe(0);
    expect(exec.sellProceedsBps).toBe(-100);
    expect(adjustedReferencePrice(50, 2)).toBe(100);
    expect(adjustedReferencePrice(50, null)).toBe(50);
    expect(adjustedReferencePrice(null, 2)).toBeNull();
  });
});

describe("off-hours outlier quarantine", () => {
  it.each(["closed", "holiday", "pre", "post"] as const)(
    "%s session quarantines |basis| > 500 bps",
    (session) => {
      expect(
        computeState({
          session,
          quoteAgeSec: 30,
          tokenDataAgeSec: 20,
          unitStatus: "VERIFIED",
          rawBasisBps: -650,
        }).state
      ).toBe("EXCLUDED");
      expect(
        computeState({
          session,
          quoteAgeSec: 30,
          tokenDataAgeSec: 20,
          unitStatus: "VERIFIED",
          rawBasisBps: 120,
        }).state
      ).toBe("INDICATIVE");
    }
  );
});

describe("neutral not-quoted grade", () => {
  it("not quoted grades —, quoted-but-failed grades X", () => {
    expect(
      computeGrade({
        state: "INDICATIVE",
        unitStatus: "VERIFIED",
        roundTripBps: null,
        routeOk: false,
        quoted: false,
      }).grade
    ).toBe("—");
    expect(
      computeGrade({
        state: "LIVE",
        unitStatus: "VERIFIED",
        roundTripBps: null,
        routeOk: false,
        quoted: false,
      }).grade
    ).toBe("—");
    expect(
      computeGrade({
        state: "INDICATIVE",
        unitStatus: "VERIFIED",
        roundTripBps: null,
        routeOk: false,
        quoted: true,
      }).grade
    ).toBe("X");
    // Excluded/stale stay X even when never quoted.
    expect(
      computeGrade({
        state: "EXCLUDED",
        unitStatus: "UNVERIFIED",
        roundTripBps: null,
        routeOk: false,
        quoted: false,
      }).grade
    ).toBe("X");
  });

  it("material multiplier caps LIVE grade at B", () => {
    expect(
      computeGrade({
        state: "LIVE",
        unitStatus: "VERIFIED",
        roundTripBps: 20,
        routeOk: true,
        quoted: true,
        unitMultiplier: 1.1107874769543729,
      }).grade
    ).toBe("B");
    expect(
      computeGrade({
        state: "LIVE",
        unitStatus: "VERIFIED",
        roundTripBps: 20,
        routeOk: true,
        quoted: true,
        unitMultiplier: 1,
      }).grade
    ).toBe("A");
  });
});

describe("resolveLastCloseDate", () => {
  const friCloseSec = Math.floor(Date.parse("2026-12-11T21:00:00Z") / 1000); // Fri 16:00 ET
  it("weekend run uses Friday quote date, not stuck previous value", () => {
    expect(
      resolveLastCloseDate({
        session: "closed",
        now: new Date("2026-12-12T12:00:00Z"), // Saturday
        quoteTimesSec: [friCloseSec],
        previous: "2026-12-10",
      })
    ).toBe("2026-12-11");
  });

  it("pre-market print today does not become last close", () => {
    const monPreSec = Math.floor(Date.parse("2026-12-14T13:00:00Z") / 1000); // Mon 08:00 ET
    expect(
      resolveLastCloseDate({
        session: "pre",
        now: new Date("2026-12-14T13:05:00Z"),
        quoteTimesSec: [monPreSec, friCloseSec],
        previous: "2026-12-10",
      })
    ).toBe("2026-12-11");
  });

  it("regular/post session resolves to today NY", () => {
    expect(
      resolveLastCloseDate({
        session: "regular",
        now: new Date("2026-12-14T16:00:00Z"),
        quoteTimesSec: [],
        previous: "2026-12-11",
      })
    ).toBe("2026-12-14");
  });

  it("falls back to previous when no quote timestamps", () => {
    expect(
      resolveLastCloseDate({
        session: "closed",
        now: new Date("2026-12-12T12:00:00Z"),
        quoteTimesSec: [null, undefined],
        previous: "2026-12-11",
      })
    ).toBe("2026-12-11");
  });
});

describe("snapshot source wiring", () => {
  it("URL alone selects remote; explicit local wins", () => {
    const url = "https://raw.githubusercontent.com/Anekenonso/Basis/data/snapshot.json";
    expect(resolveDataSource(undefined, url)).toBe("remote");
    expect(resolveDataSource("", url)).toBe("remote");
    expect(resolveDataSource("remote", undefined)).toBe("remote");
    expect(resolveDataSource("local", url)).toBe("local");
    expect(resolveDataSource(undefined, undefined)).toBe("local");
    expect(resolveDataSource("typo", undefined)).toBe("local");
  });

  it("tape URL derives from snapshot URL directory", () => {
    expect(
      tapeUrlFor("https://raw.githubusercontent.com/Anekenonso/Basis/data/snapshot.json")
    ).toBe("https://raw.githubusercontent.com/Anekenonso/Basis/data/tape.json");
    expect(tapeUrlFor("https://example.com/x/y.json")).toBe("https://example.com/x/tape.json");
  });
});

describe("snapshotBasisBps transitional correction", () => {
  it("adjusts pre-fix rows, leaves post-fix rows unchanged", async () => {
    const { snapshotBasisBps } = await import("../lib/basis");
    // STRCx stored +1224.4744 with no unitMultiplier -> ~+105
    const corrected = snapshotBasisBps(1224.4744, undefined, 1.1107874769543729);
    expect(corrected!).toBeGreaterThan(100);
    expect(corrected!).toBeLessThan(110);
    expect(snapshotBasisBps(105.0, 1.1107874769543729, 1.1107874769543729)).toBe(105.0);
    expect(snapshotBasisBps(null, undefined, 2)).toBeNull();
    expect(snapshotBasisBps(50, undefined, 1)).toBe(50);
  });
});
