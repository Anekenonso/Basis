import type { Grade, State, UnitStatus } from "./types";

export interface GradeInput {
  state: State;
  unitStatus: UnitStatus;
  roundTripBps: number | null;
  routeOk: boolean;
  /**
   * False when no executable quote was attempted (outside the collector's
   * top-K by reserve, or live quotes unavailable). Unknown executability
   * grades neutral "—", never "X" (which asserts not-executable).
   */
  quoted?: boolean;
  /** scaledUiAmountConfig multiplier; materially != 1 caps grade at B. */
  unitMultiplier?: number | null;
}

export function computeGrade(input: GradeInput): { grade: Grade; reasons: string[] } {
  const { state, unitStatus, roundTripBps, routeOk } = input;
  if (state === "EXCLUDED" || state === "STALE") {
    return {
      grade: "X",
      reasons: [
        state === "EXCLUDED"
          ? "Excluded from rankings"
          : "Data stale during regular session",
      ],
    };
  }

  if (input.quoted === false) {
    return {
      grade: "—",
      reasons: [
        "Not quoted at reference size in the latest snapshot (outside top tokens by reserve); executability unknown",
      ],
    };
  }

  if (!routeOk || roundTripBps === null) {
    return { grade: "X", reasons: ["Not executable via aggregator"] };
  }

  if (state === "INDICATIVE") {
    return {
      grade: "C",
      reasons: ["Market outside regular US session (indicative vs last close)"],
    };
  }

  // state === "LIVE"
  const multiplierAdjusted =
    input.unitMultiplier !== null &&
    input.unitMultiplier !== undefined &&
    Math.abs(input.unitMultiplier - 1) > 0.001;
  if (unitStatus === "VERIFIED" && !multiplierAdjusted && roundTripBps <= 50) {
    return { grade: "A", reasons: ["LIVE session, verified 1:1 units, round-trip <= 50 bps"] };
  }

  if ((unitStatus === "VERIFIED" || unitStatus === "ADJUSTED") && roundTripBps <= 150) {
    const reasons = ["LIVE session", `round-trip ${roundTripBps.toFixed(1)} bps <= 150 bps`];
    if (unitStatus === "ADJUSTED") reasons.push("unit ratio adjusted from issuer docs");
    if (multiplierAdjusted) {
      reasons.push(
        `basis adjusted for scaled-UI multiplier x${input.unitMultiplier!.toFixed(4)}`
      );
    }
    return { grade: "B", reasons };
  }

  return {
    grade: "C",
    reasons: [`LIVE session with wide round-trip (${roundTripBps.toFixed(1)} bps > 150 bps)`],
  };
}

export interface RiskFlagsInput {
  notionalUsd: number;
  reserveUsd: number | null;
  roundTripBps: number | null;
  state: State;
  pMid: number | null;
  smallestExecPrice: number | null;
  topPoolConcentrated?: boolean;
  issuerControlledFeatures?: boolean;
}

export function computeRiskFlags(input: RiskFlagsInput): string[] {
  const flags: string[] = [];
  if (input.reserveUsd !== null && input.reserveUsd > 0 && input.notionalUsd > input.reserveUsd * 0.1) {
    flags.push("Thin pool: size exceeds 10% of total reserve");
  }
  if (input.topPoolConcentrated) {
    flags.push("Concentration: one pool holds >90% of reserve");
  }
  if (input.roundTripBps !== null && input.roundTripBps > 150) {
    flags.push("Wide round trip (>150 bps)");
  }
  if (input.state !== "LIVE") {
    flags.push("Reference not live");
  }
  if (
    input.pMid !== null &&
    input.pMid > 0 &&
    input.smallestExecPrice !== null &&
    Math.abs((input.smallestExecPrice / input.pMid - 1) * 10000) > 200
  ) {
    flags.push("Quote mismatch (>200 bps from mid)");
  }
  if (input.issuerControlledFeatures) {
    flags.push("Issuer-controlled Token-2022 features (transfer hook / pausable / permanent delegate)");
  }
  return flags;
}
