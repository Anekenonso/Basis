"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Snapshot, TokenSnapshot } from "@/lib/types";
import { BpsCell, formatUsdCompact, GradeChip, StateChip } from "./Chips";
import { FreshnessLine, StaleSnapshotBanner } from "./Freshness";

interface Props {
  snapshot: Snapshot;
  source: "remote" | "local" | "seed";
  fallbackNotice: string | null;
}

type SortKey = "reserve" | "roundTrip" | "gap";

export function RadarClient({ snapshot, source, fallbackNotice }: Props) {
  const [useLastLive, setUseLastLive] = useState(false);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("reserve");
  const [showAll, setShowAll] = useState(false);

  const activeMap = useLastLive && snapshot.lastLive ? snapshot.lastLive.tokens : snapshot.tokens;
  const activeUpdated = useLastLive && snapshot.lastLive ? snapshot.lastLive.at : snapshot.updated;

  const tracked = useMemo(
    () => Object.values(activeMap).filter((t) => t.state !== "EXCLUDED"),
    [activeMap]
  );
  const quotedCount = tracked.filter((t) => t.exec?.routeOk).length;
  const notQuotedCount = tracked.length - quotedCount;
  const searching = query.trim().length > 0;

  const allTokens = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracked
      // Default view is quoted-only so the radar opens on executable rows,
      // not a wall of not-quoted tokens. An explicit search overrides the
      // filter so a searched token is never silently hidden.
      .filter((t) => (showAll || q ? true : Boolean(t.exec?.routeOk)))
      .filter((t) => {
        if (!q) return true;
        return (
          t.symbol.toLowerCase().includes(q) ||
          t.ticker.toLowerCase().includes(q) ||
          t.issuerName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "roundTrip") {
          return (a.exec?.roundTripBps ?? 999999) - (b.exec?.roundTripBps ?? 999999);
        }
        if (sortBy === "gap") {
          return Math.abs(b.rawBasisBps ?? -1) - Math.abs(a.rawBasisBps ?? -1);
        }
        return (b.reserveUsd ?? 0) - (a.reserveUsd ?? 0);
      });
  }, [tracked, query, sortBy, showAll]);

  const liveRows = useMemo(() => allTokens.filter((t) => t.state === "LIVE"), [allTokens]);
  const indicativeRows = useMemo(() => allTokens.filter((t) => t.state !== "LIVE"), [allTokens]);

  const renderTable = (rows: TokenSnapshot[], title: string, subtitle: string) => (
    <section className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <span className="text-xs font-mono text-muted-foreground">{rows.length} tokens</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs whitespace-nowrap">
          <thead className="bg-background text-muted-foreground border-b border-border">
            <tr>
              <th className="px-4 py-3 font-medium">Token / Issuer</th>
              <th className="px-3 py-3 font-medium">Underlying</th>
              <th className="px-3 py-3 font-medium">State</th>
              <th className="px-3 py-3 font-medium">Grade</th>
              <th className="px-3 py-3 font-medium">Mid Gap</th>
              <th className="px-3 py-3 font-medium">Buy ($10K)</th>
              <th className="px-3 py-3 font-medium">Round Trip ($10K)</th>
              <th className="px-3 py-3 font-medium">Reserve</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {rows.map((t) => (
              <tr key={t.mint} className="hover:bg-card transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]">
                <td className="px-4 py-3">
                  <div className="font-semibold text-foreground">{t.symbol}</div>
                  <div className="text-xs text-muted-foreground">{t.issuerName}</div>
                </td>
                <td className="px-3 py-3">
                  <Link
                    href={`/asset/${encodeURIComponent(t.ticker)}`}
                    className="font-mono font-medium text-muted-foreground hover:text-muted-foreground underline-offset-2 hover:underline"
                  >
                    {t.ticker}
                  </Link>
                </td>
                <td className="px-3 py-3">
                  <StateChip state={t.state} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-1.5" title={t.gradeReasons?.join("; ")}>
                    <GradeChip grade={t.grade} />
                    {t.flags.length > 0 && (
                      <span className="text-xs text-muted-foreground">{t.flags.length} flags</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <BpsCell bps={t.rawBasisBps} />
                </td>
                <td className="px-3 py-3">
                  {t.exec?.routeOk ? (
                    <BpsCell bps={t.exec.buyCostBps} />
                  ) : (
                    <span className="text-muted-foreground">Not quoted at $10K</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  {t.exec?.routeOk ? (
                    <BpsCell bps={t.exec.roundTripBps} />
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
                  {formatUsdCompact(t.reserveUsd)}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/ticket/${t.mint}`}
                    className="inline-flex items-center px-3 py-1 rounded bg-card hover:bg-muted text-foreground border border-border text-xs font-medium transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
                  >
                    Ticket &amp; Ladder
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Executable Basis Radar
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Solana tokenized stocks &amp; ETFs priced at real DEX execution size vs US share reference state.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1 rounded-md bg-card border border-border text-muted-foreground font-mono">
            Source: {source}
          </span>
          <span className="px-3 py-1 rounded-md bg-card border border-border text-muted-foreground font-mono">
            <FreshnessLine
              updated={activeUpdated}
              marketOpen={snapshot.market.open && !useLastLive}
              lastCloseDate={snapshot.market.lastCloseDate}
              label={useLastLive ? "Last live session" : "Snapshot"}
            />
          </span>
          <Link
            href="/coverage"
            className="px-3 py-1 rounded-md bg-muted border border-border text-muted-foreground hover:bg-muted transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
          >
            {snapshot.excluded.length} Excluded
          </Link>
        </div>
      </div>

      <p className="text-xs text-muted-foreground -mt-3">
        Radar figures are the collector <strong>snapshot</strong> at the $10K reference size.
        Opening a ticket <strong>re-quotes live</strong>, so ticket numbers can differ from the
        radar — they are from a later moment, not a correction.
      </p>

      {!useLastLive && (
        <StaleSnapshotBanner
          updated={snapshot.updated}
          marketOpen={snapshot.market.open}
          lastCloseDate={snapshot.market.lastCloseDate}
        />
      )}

      {fallbackNotice && (
        <div className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-xs text-primary">
          {fallbackNotice}
        </div>
      )}

      {/* Market Banner */}
      <div
        className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          snapshot.market.open && !useLastLive
            ? "border-primary/40 bg-primary/10"
            : "border-primary/40 bg-primary/10"
        }`}
      >
        <div className="text-xs sm:text-sm">
          {snapshot.market.open && !useLastLive ? (
            <span className="text-primary font-medium">
              US Market LIVE (regular session). Rankings reflect real-time executable basis.
            </span>
          ) : (
            <span className="text-primary font-medium">
              US Market {snapshot.market.session.toUpperCase()} — figures are INDICATIVE vs last regular close
              {snapshot.market.lastCloseDate ? ` (${snapshot.market.lastCloseDate})` : ""}.
            </span>
          )}
        </div>
        {snapshot.lastLive && (
          <button
            type="button"
            onClick={() => setUseLastLive((v) => !v)}
            className="px-3 py-2 rounded-md text-xs font-medium bg-background border border-border text-foreground hover:bg-card transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] self-start sm:self-auto"
          >
            {useLastLive ? "View Current Snapshot" : "View Last Live Session"}
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by ticker (NVDA), token (NVDAx), or issuer..."
          aria-label="Filter tokens"
          className="w-full sm:max-w-sm rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-border"
        />
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
              className="rounded border-slate-600 bg-card"
            />
            Show all {tracked.length} tracked (incl. {notQuotedCount} not quoted at $10K)
          </label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort tokens by"
            className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground"
          >
            <option value="reserve">Sort: Pool Reserve</option>
            <option value="roundTrip">Sort: Lowest Round-Trip ($10K)</option>
            <option value="gap">Sort: Largest Mid Gap</option>
          </select>
        </div>
      </div>

      <p className="text-xs text-muted-foreground -mt-3" aria-live="polite">
        {searching
          ? `Search includes not-quoted tokens · ${allTokens.length} match${allTokens.length === 1 ? "" : "es"}`
          : showAll
            ? `Showing all ${tracked.length} tracked tokens · ${quotedCount} quoted at $10K, ${notQuotedCount} not quoted`
            : `Showing ${quotedCount} tokens quoted at $10K · ${notQuotedCount} not-quoted tokens hidden`}
      </p>

      {liveRows.length > 0 &&
        renderTable(
          liveRows,
          "LIVE Rankings",
          "Regular US session active; freshness <= 120s and verified 1:1 units."
        )}

      {indicativeRows.length > 0 &&
        renderTable(
          indicativeRows,
          "INDICATIVE & Off-Hours Tokens",
          "Outside regular US hours or stale reference; shown separately from LIVE rankings."
        )}

      {allTokens.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground space-y-3">
          <p>No tokens match your filter.</p>
          {!showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="px-3 py-2 rounded border border-border bg-background text-foreground text-xs font-medium hover:bg-muted"
            >
              Show all tracked tokens
            </button>
          )}
        </div>
      )}
    </div>
  );
}
