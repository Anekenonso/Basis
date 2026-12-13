/**
 * Human freshness helpers shared by server and client components.
 * All epochs are seconds (snapshot.updated, exec.quoteT, TicketResponse.asOf).
 */

/** Collector runs every 15 min in-session and hourly off-hours; allow one missed cycle. */
export const STALE_THRESHOLD_SEC = { marketOpen: 30 * 60, marketClosed: 2 * 60 * 60 } as const;

export function ageSec(epochSec: number, nowSec: number): number {
  return Math.max(0, Math.floor(nowSec - epochSec));
}

/** "just now" | "5 min ago" | "3 h ago" | "2 d ago" */
export function formatAge(epochSec: number, nowSec: number): string {
  const age = ageSec(epochSec, nowSec);
  if (age < 60) return "just now";
  if (age < 60 * 60) return `${Math.floor(age / 60)} min ago`;
  if (age < 48 * 60 * 60) {
    const h = age / 3600;
    return `${h < 10 ? h.toFixed(1).replace(/\.0$/, "") : Math.floor(h)} h ago`;
  }
  return `${Math.floor(age / 86400)} d ago`;
}

export function isStaleSnapshot(
  updatedEpochSec: number,
  nowSec: number,
  marketOpen: boolean
): boolean {
  const threshold = marketOpen
    ? STALE_THRESHOLD_SEC.marketOpen
    : STALE_THRESHOLD_SEC.marketClosed;
  return ageSec(updatedEpochSec, nowSec) > threshold;
}

export function formatUtc(epochSec: number): string {
  return `${new Date(epochSec * 1000).toISOString().replace("T", " ").slice(0, 16)} UTC`;
}

/** "+19.5 bps (+0.20%)" — bps with the % equivalent alongside. */
export function formatBpsWithPct(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) return "—";
  const sign = bps > 0 ? "+" : "";
  return `${sign}${bps.toFixed(1)} bps (${sign}${(bps / 100).toFixed(2)}%)`;
}
