import { CONFIG } from "./config";
import type { MarketSession, State, UnitStatus } from "./types";

const nyFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function getNyParts(date: Date) {
  const parts = nyFormatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = get("weekday");
  const hour = Number.parseInt(get("hour"), 10) % 24;
  const minute = Number.parseInt(get("minute"), 10);
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;
  return { weekday, hour, minute, minutesOfDay: hour * 60 + minute, dateStr };
}

export function sessionFor(date: Date, isHoliday = false): MarketSession {
  if (isHoliday) return "holiday";
  const { weekday, minutesOfDay } = getNyParts(date);
  if (weekday === "Sat" || weekday === "Sun") return "closed";
  if (minutesOfDay >= 9 * 60 + 30 && minutesOfDay < 16 * 60) return "regular";
  if (minutesOfDay >= 4 * 60 && minutesOfDay < 9 * 60 + 30) return "pre";
  if (minutesOfDay >= 16 * 60 && minutesOfDay < 20 * 60) return "post";
  return "closed";
}

export interface ComputeStateInput {
  session: MarketSession;
  quoteAgeSec: number | null;
  tokenDataAgeSec: number | null;
  unitStatus: UnitStatus;
  rawBasisBps: number | null;
  maxAgeSec?: number;
  quarantineBps?: number;
}

export function computeState(input: ComputeStateInput): { state: State; reason: string | null } {
  const maxAge = input.maxAgeSec ?? CONFIG.stateMaxAgeSec;
  const quarantine = input.quarantineBps ?? CONFIG.quarantineBps;

  if (input.unitStatus === "UNVERIFIED") {
    return { state: "EXCLUDED", reason: "units unverified" };
  }

  if (
    input.session === "closed" ||
    input.session === "holiday" ||
    input.session === "pre" ||
    input.session === "post"
  ) {
    return {
      state: "INDICATIVE",
      reason:
        input.session === "pre" || input.session === "post"
          ? `${input.session}-market: indicative vs last regular close`
          : "market closed: indicative vs last regular close",
    };
  }

  // Regular session
  if (
    input.quoteAgeSec === null ||
    input.tokenDataAgeSec === null ||
    input.quoteAgeSec > maxAge ||
    input.tokenDataAgeSec > maxAge
  ) {
    return { state: "STALE", reason: "reference or token data stale/missing" };
  }

  if (input.rawBasisBps !== null && Math.abs(input.rawBasisBps) > quarantine) {
    return { state: "EXCLUDED", reason: "basis outlier, check units or corporate action" };
  }

  return { state: "LIVE", reason: null };
}
