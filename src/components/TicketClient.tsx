"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usableDepth } from "@/lib/basis";
import { CONFIG, TOLERANCE_OPTIONS } from "@/lib/config";
import { formatAge, formatBpsWithPct, formatUtc, isStaleSnapshot } from "@/lib/freshness";
import type { TicketResponse } from "@/lib/types";
import { BpsCell, formatUsdCompact, GradeChip, StateChip } from "./Chips";
import { useNowSec } from "./Freshness";

export function TicketClient({ initial }: { initial: TicketResponse }) {
  const [data, setData] = useState<TicketResponse>(initial);
  const [tol, setTol] = useState<number>(initial.toleranceBps);
  // Starts true: snapshot is on screen, live re-quote is in flight.
  const [loading, setLoading] = useState(true);
  const [liveError, setLiveError] = useState<string | null>(null);
  const nowSec = useNowSec(1);
  const requestSeq = useRef(0);
  // Snapshot reference-size buy cost, so the live figure can be explained
  // against the radar/snapshot number the user just saw.
  const snapshotBuyBps =
    initial.ladder.find((l) => l.n === CONFIG.refSize)?.buyCostBps ?? null;

  const isSnapshot = data.source !== "live";
  // nowSec is null until mount (server prerender cannot read the clock);
  // age-dependent labels fall back to the absolute snapshot time.
  const age = nowSec === null ? 0 : Math.max(0, nowSec - data.asOf);
  const snapshotAgeLabel =
    nowSec === null ? formatUtc(data.asOf) : formatAge(data.asOf, nowSec);
  const snapshotStale =
    nowSec !== null &&
    data.snapshotUpdated !== undefined &&
    isStaleSnapshot(data.snapshotUpdated, nowSec, data.market.open);

  const loadLive = useCallback(async () => {
    const seq = ++requestSeq.current;
    try {
      const res = await fetch(`/api/ticket/${initial.token.mint}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as TicketResponse;
      if (seq !== requestSeq.current) return;
      setData(json);
    } catch {
      if (seq !== requestSeq.current) return;
      setLiveError(
        "Live re-quote failed — showing the latest snapshot figures instead. Use Refresh Quotes to retry."
      );
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [initial.token.mint]);

  // Instant snapshot render first, then live quotes swap in. State only
  // updates after the fetch resolves; the snapshot is already on screen.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadLive();
  }, [loadLive]);

  function refresh() {
    setLoading(true);
    setLiveError(null);
    void loadLive();
  }

  // Tolerance only re-derives usable depth from the ladder already on
  // screen — no need to re-quote Jupiter for it.
  const depth = useMemo(
    () =>
      usableDepth(
        data.ladder.map((l) => ({ n: l.n, roundTripBps: l.routeOk ? l.roundTripBps : null })),
        tol
      ),
    [data.ladder, tol]
  );

  const chartData = data.ladder.map((l) => ({
    size: `$${(l.n / 1000).toFixed(l.n < 1000 ? 1 : 0)}K`,
    roundTripBps: l.routeOk ? l.roundTripBps : null,
  }));

  // Y-domain always includes 0 and the tolerance line, so T is never
  // drawn off-scale when round trips are far above/below it.
  const chartValues = chartData
    .map((d) => d.roundTripBps)
    .filter((v): v is number => v !== null);
  const yMin = Math.min(0, tol, ...chartValues);
  const yMax = Math.max(0, tol, ...chartValues);
  const yPad = Math.max(10, (yMax - yMin) * 0.15);

  const liveBuyBps = data.ladder.find((l) => l.n === CONFIG.refSize)?.buyCostBps ?? null;
  const buyMoved =
    !isSnapshot &&
    snapshotBuyBps !== null &&
    liveBuyBps !== null &&
    Math.abs(liveBuyBps - snapshotBuyBps) >= 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold text-foreground">{data.token.symbol}</h1>
            <StateChip state={data.state} />
            <GradeChip grade={data.grade} />
            <span
              className={`px-2 py-0.5 rounded text-xs font-medium border ${
                isSnapshot
                  ? "bg-muted text-muted-foreground border-border"
                  : "bg-primary/15 text-primary border-primary/40"
              }`}
            >
              {isSnapshot ? "Snapshot figures" : "Live re-quote"}
            </span>
            <Link
              href={`/asset/${encodeURIComponent(data.token.ticker)}`}
              className="text-xs font-mono text-muted-foreground hover:underline"
            >
              Compare {data.token.ticker} issuers →
            </Link>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {data.token.issuerName} · Mint <code className="font-mono text-xs">{data.token.mint}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1 rounded border font-mono border-border bg-card text-muted-foreground">
            {isSnapshot
              ? `Snapshot ${snapshotAgeLabel}`
              : `Quoted ${age}s ago${age > 60 ? " (expired — refetch)" : ""}`}
          </span>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="px-3 py-2 rounded bg-primary hover:opacity-90 disabled:opacity-50 text-primary-foreground font-semibold transition-opacity duration-200"
          >
            {loading ? "Quoting…" : "Refresh Quotes"}
          </button>
          <Link
            href={`/share/${encodeURIComponent(data.token.symbol)}/10000`}
            className="px-3 py-2 rounded border border-border bg-card hover:bg-muted text-foreground font-medium"
          >
            Share Card
          </Link>
        </div>
      </div>

      {/* Snapshot-vs-live explainer / loading / error */}
      {loading && isSnapshot && (
        <div
          className="rounded-lg border border-border bg-card px-4 py-3 text-xs sm:text-sm text-muted-foreground"
          aria-live="polite"
        >
          Showing snapshot figures from {snapshotAgeLabel} while live Jupiter quotes
          load…
          <div className="mt-3 space-y-2" aria-hidden="true">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-4 w-1/2 rounded" />
          </div>
        </div>
      )}
      {liveError && (
        <div role="alert" className="rounded-lg border border-orange-500/50 bg-orange-500/10 px-4 py-3 text-xs sm:text-sm text-orange-200">
          {liveError}
        </div>
      )}
      {snapshotStale && (
        <div role="alert" className="rounded-lg border border-orange-500/50 bg-orange-500/10 px-4 py-3 text-xs sm:text-sm text-orange-200">
          <strong>Stale snapshot:</strong> the collector snapshot behind the radar is from{" "}
          {nowSec === null ? formatUtc(data.snapshotUpdated!) : formatAge(data.snapshotUpdated!, nowSec)}
          {!data.market.open && data.market.lastCloseDate
            ? `, against the last US close on ${data.market.lastCloseDate}`
            : ""}
          . {isSnapshot ? "Live quotes are still loading." : "The ladder below is a live re-quote."}
        </div>
      )}
      {buyMoved && (
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-xs sm:text-sm text-muted-foreground">
          Why this differs from the radar: the radar shows the collector snapshot (buy{" "}
          {formatBpsWithPct(snapshotBuyBps)} at ${CONFIG.refSize.toLocaleString("en-US")},{" "}
          {data.snapshotUpdated && nowSec !== null
            ? formatAge(data.snapshotUpdated, nowSec)
            : "earlier"}
          ); this ticket
          just re-quoted live at {formatBpsWithPct(liveBuyBps)}. Quotes move between snapshot and
          click — neither number is wrong, they are from different moments.
        </div>
      )}
      {!data.market.open && (
        <p className="text-xs text-muted-foreground">
          US market {data.market.session} — gaps are INDICATIVE vs the last regular close
          {data.market.lastCloseDate ? ` (${data.market.lastCloseDate})` : ""}, even when the DEX
          quote itself is live.
        </p>
      )}

      {data.notes.length > 0 && (
        <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-primary space-y-1">
          {data.notes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">
            Mid Gap vs Reference ({isSnapshot ? "snapshot" : "live"})
          </div>
          <div className="mt-1 text-lg">
            <BpsCell bps={data.rawBasisBps} showDirection />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">
            Usable Depth (T = {tol} bps / {(tol / 100).toFixed(2)}%)
          </div>
          <div className="mt-1 text-lg font-mono font-semibold text-foreground">
            {loading && isSnapshot ? "…" : depth.label}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Pool Reserve / 24h Vol</div>
          <div className="mt-1 text-lg font-mono text-foreground">
            {formatUsdCompact(data.reserveUsd)}{" "}
            <span className="text-xs text-muted-foreground">/ {formatUsdCompact(data.vol24Usd)}</span>
          </div>
        </div>
        {data.zScore.z !== null && (
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="text-xs text-muted-foreground">Historical Gap Z-Score</div>
            <div className="mt-1 text-sm font-mono text-foreground">
              {`z = ${data.zScore.z.toFixed(2)} (n=${data.zScore.n}) — ${data.zScore.label}`}
            </div>
          </div>
        )}
      </div>

      {data.bestVenue && (
        <p className="text-xs text-muted-foreground">
          Best {data.token.ticker} venue in the latest snapshot:{" "}
          <Link href={`/ticket/${data.bestVenue.mint}`} className="underline text-foreground">
            {data.bestVenue.symbol}
          </Link>{" "}
          ({data.bestVenue.issuerName}, grade {data.bestVenue.grade}) at buy{" "}
          {formatBpsWithPct(data.bestVenue.buyCostBps)}
          {data.bestVenue.marginBps !== null
            ? ` — ${formatBpsWithPct(data.bestVenue.marginBps)} cheaper than the next venue`
            : ""}
          . Snapshot figure; open its ticket for a live re-quote.
        </p>
      )}

      {/* Tolerance Selector */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Round-trip tolerance (T):</span>
        {TOLERANCE_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            aria-pressed={tol === opt}
            onClick={() => setTol(opt)}
            className={`px-3 py-1 rounded border font-mono transition-colors duration-200 ${
              tol === opt
                ? "border-primary bg-primary text-primary-foreground font-semibold"
                : "border-border bg-background text-muted-foreground hover:bg-card"
            }`}
          >
            {opt} bps ({(opt / 100).toFixed(2)}%)
          </button>
        ))}
      </div>

      {/* Ladder Table */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">
            Executable Size Ladder ({isSnapshot ? "snapshot" : "live Jupiter re-quote"})
          </h2>
          <p className="text-xs text-muted-foreground">
            {isSnapshot
              ? `Collector snapshot ${snapshotAgeLabel}; only the $${CONFIG.refSize.toLocaleString("en-US")} reference size is quoted in the snapshot. Live ladder loading…`
              : "Simulated at slippageBps = 50; figures use quoted output amounts."}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-background text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Notional</th>
                <th className="px-3 py-3 font-medium">Buy Cost</th>
                <th className="px-3 py-3 font-medium">Sell Proceeds</th>
                <th className="px-3 py-3 font-medium">Round Trip</th>
                <th className="px-3 py-3 font-medium">Price Impact %</th>
                <th className="px-4 py-3 font-medium">Route DEXes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.ladder.map((row) => (
                <tr key={row.n} className={loading && !row.routeOk ? "opacity-70" : undefined}>
                  <td className="px-4 py-3 font-mono font-medium text-foreground">
                    ${row.n.toLocaleString("en-US")}
                  </td>
                  {row.routeOk ? (
                    <>
                      <td className="px-3 py-3">
                        <BpsCell bps={row.buyCostBps} />
                      </td>
                      <td className="px-3 py-3">
                        <BpsCell bps={row.sellProceedsBps} showDirection />
                      </td>
                      <td className="px-3 py-3">
                        <BpsCell bps={row.roundTripBps} />
                      </td>
                      <td className="px-3 py-3 font-mono text-muted-foreground">
                        {row.priceImpactPct !== null ? `${(row.priceImpactPct * 100).toFixed(3)}%` : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {row.routeDexes.join(" → ") || "—"}
                        {row.note ? <span className="block text-xs">{row.note}</span> : null}
                      </td>
                    </>
                  ) : loading ? (
                    <td colSpan={5} className="px-3 py-3">
                      <div className="skeleton h-4 w-56 max-w-full rounded" aria-label="Loading live quote" />
                    </td>
                  ) : (
                    <td colSpan={5} className="px-3 py-3 text-muted-foreground">
                      {row.note ?? "not executable via the aggregator right now"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Chart */}
      <section className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">
          Round-Trip Cost Curve vs Tolerance ({isSnapshot ? "snapshot" : "live"})
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
              <XAxis dataKey="size" stroke="#94a3b8" fontSize={12} />
              <YAxis
                stroke="#94a3b8"
                fontSize={12}
                unit=" bps"
                domain={[Math.floor(yMin - yPad), Math.ceil(yMax + yPad)]}
                allowDataOverflow={false}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#0d131b", borderColor: "#334155", color: "#e2e8f0" }}
                formatter={(value) => [
                  typeof value === "number" ? formatBpsWithPct(value) : "—",
                  "Round trip",
                ]}
              />
              <ReferenceLine
                y={tol}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: `T=${tol} bps (${(tol / 100).toFixed(2)}%)`, fill: "#f59e0b", fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="roundTripBps"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={{ r: 4 }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Grade Reasons & Risk Flags */}
      <section className="rounded-xl border border-border bg-card p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <h3 className="font-semibold text-foreground mb-2">Grade {data.grade} Reasons</h3>
          {data.reasons.length === 0 ? (
            <p className="text-muted-foreground">
              {loading ? "Loading live grade reasons…" : "No grade reasons recorded."}
            </p>
          ) : (
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              {data.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="font-semibold text-foreground mb-2">Risk Flags</h3>
          {data.flags.length === 0 ? (
            <p className="text-muted-foreground">No active risk flags.</p>
          ) : (
            <ul className="list-disc pl-5 space-y-1 text-primary">
              {data.flags.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
