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

  // Outlier quarantine applies in every session. Off-hours the reference is
  // the last close, so a >500 bps multiplier-adjusted gap is a unit/pricing
  // suspect (e.g. sndkx +72,479 bps), not an INDICATIVE opportunity.
  if (input.rawBasisBps !== null && Math.abs(input.rawBasisBps) > quarantine) {
    return {
      state: "EXCLUDED",
      reason: `basis outlier (${input.rawBasisBps.toFixed(1)} bps after unit-multiplier adjustment), check units or corporate action`,
    };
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

  return { state: "LIVE", reason: null };
}

/**
 * Date (America/New_York, YYYY-MM-DD) of the most recent regular-session
 * close that the reference prices represent.
 *
 * Derived fresh from Finnhub quote timestamps on every run — never carried
 * forward blindly. The previous logic only set it when empty, so it stuck
 * at 2026-12-10 through Friday 2026-12-11's close and the weekend.
 *
 * - regular/post: today's close is the reference (post) or in progress.
 * - pre/closed/holiday: latest quote timestamp before today NY; a
 *   pre-market print today does not make today the last close.
 * - No usable quote timestamps: keep the previous value (may be null).
 */
export function resolveLastCloseDate(input: {
  session: MarketSession;
  now: Date;
  quoteTimesSec: Array<number | null | undefined>;
  previous: string | null;
}): string | null {
  const todayNy = getNyParts(input.now).dateStr;
  if (input.session === "regular" || input.session === "post") {
    return todayNy;
  }
  let latest: string | null = null;
  for (const t of input.quoteTimesSec) {
    if (!t || t <= 0) continue;
    const dateStr = getNyParts(new Date(t * 1000)).dateStr;
    if (dateStr < todayNy && (latest === null || dateStr > latest)) {
      latest = dateStr;
    }
  }
  return latest ?? input.previous;
}
