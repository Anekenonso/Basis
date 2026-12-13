"use client";

import { useCallback, useSyncExternalStore } from "react";
import { formatAge, formatUtc, isStaleSnapshot } from "@/lib/freshness";

interface FreshnessProps {
  /** Snapshot epoch seconds. */
  updated: number;
  marketOpen: boolean;
  lastCloseDate?: string | null;
  label?: string;
}

/**
 * Current time is only known on the client (Next prerender forbids
 * Date.now() on the server), so SSR/first paint shows the absolute UTC
 * timestamp and the human age swaps in after mount.
 */
export function useNowSec(tickSec = 30): number | null {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const timer = setInterval(onStoreChange, tickSec * 1000);
      return () => clearInterval(timer);
    },
    [tickSec]
  );
  const getSnapshot = useCallback(
    () => Math.floor(Date.now() / 1000 / tickSec) * tickSec,
    [tickSec]
  );
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

/** "Snapshot 11 h ago · vs last close 2026-12-10" (absolute UTC before mount) */
export function FreshnessLine({
  updated,
  marketOpen,
  lastCloseDate,
  label = "Snapshot",
}: FreshnessProps) {
  const nowSec = useNowSec();
  const stale = nowSec !== null && isStaleSnapshot(updated, nowSec, marketOpen);
  return (
    <span className={stale ? "text-orange-300" : undefined} title={formatUtc(updated)}>
      {label}{" "}
      {nowSec === null ? formatUtc(updated) : formatAge(updated, nowSec)}
      {!marketOpen && lastCloseDate ? ` · vs last close ${lastCloseDate}` : ""}
      {stale ? " · stale" : ""}
    </span>
  );
}

/** Warning banner shown only when the snapshot is older than the collector cadence allows. */
export function StaleSnapshotBanner({ updated, marketOpen, lastCloseDate }: FreshnessProps) {
  const nowSec = useNowSec();
  if (nowSec === null || !isStaleSnapshot(updated, nowSec, marketOpen)) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-orange-500/50 bg-orange-500/10 px-4 py-3 text-xs sm:text-sm text-orange-200"
    >
      <strong>Stale snapshot:</strong> these figures are from {formatAge(updated, nowSec)} (
      {formatUtc(updated)})
      {!marketOpen && lastCloseDate ? `, against the last US close on ${lastCloseDate}` : ""}. The
      collector normally refreshes {marketOpen ? "every 15 minutes during the session" : "hourly"};
      treat snapshot numbers as indicative and open a ticket for a live re-quote.
    </div>
  );
}
