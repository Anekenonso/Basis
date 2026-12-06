import type { Grade, State, UnitStatus } from "./types";

export interface GradeInput {
  state: State;
  unitStatus: UnitStatus;
  roundTripBps: number | null;
  routeOk: boolean;
}

export function computeGrade(input: GradeInput): { grade: Grade; reasons: string[] } {
  const { state, unitStatus, roundTripBps, routeOk } = input;
  if (state === "EXCLUDED" || state === "STALE" || !routeOk || roundTripBps === null) {
    const reasons: string[] = [];
    if (state === "EXCLUDED") reasons.push("Excluded from rankings");
    else if (state === "STALE") reasons.push("Data stale during regular session");
    if (!routeOk || roundTripBps === null) reasons.push("Not executable via aggregator");
    return { grade: "X", reasons };
  }

  if (state === "INDICATIVE") {
    return {
      grade: "C",
      reasons: ["Market outside regular US session (indicative vs last close)"],
    };
  }

  // state === "LIVE"
  if (unitStatus === "VERIFIED" && roundTripBps <= 50) {
    return { grade: "A", reasons: ["LIVE session, verified 1:1 units, round-trip <= 50 bps"] };
  }

  if ((unitStatus === "VERIFIED" || unitStatus === "ADJUSTED") && roundTripBps <= 150) {
    const reasons = ["LIVE session", `round-trip ${roundTripBps.toFixed(1)} bps <= 150 bps`];
    if (unitStatus === "ADJUSTED") reasons.push("unit ratio adjusted from issuer docs");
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
