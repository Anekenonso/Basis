"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
import { TOLERANCE_OPTIONS } from "@/lib/config";
import type { TicketResponse } from "@/lib/types";
import { BpsCell, formatUsdCompact, GradeChip, StateChip } from "./Chips";

export function TicketClient({ initial }: { initial: TicketResponse }) {
  const [data, setData] = useState<TicketResponse>(initial);
  const [tol, setTol] = useState<number>(initial.toleranceBps);
  const [loading, setLoading] = useState(false);
  const [ageSec, setAgeSec] = useState(() => Math.max(0, Math.floor(Date.now() / 1000) - initial.asOf));

  useEffect(() => {
    const timer = setInterval(() => {
      setAgeSec(Math.max(0, Math.floor(Date.now() / 1000) - data.asOf));
    }, 1000);
    return () => clearInterval(timer);
  }, [data.asOf]);

  async function refresh(nextTol = tol) {
    setLoading(true);
    try {
      const res = await fetch(`/api/ticket/${data.token.mint}?tol=${nextTol}`);
      if (res.ok) {
        const json = (await res.json()) as TicketResponse;
        setData(json);
        setAgeSec(0);
      }
    } finally {
      setLoading(false);
    }
  }

  const chartData = data.ladder.map((l) => ({
    size: `$${(l.n / 1000).toFixed(l.n < 1000 ? 1 : 0)}K`,
    roundTripBps: l.routeOk ? l.roundTripBps : null,
  }));

  const isExpired = ageSec > 60;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold text-foreground">{data.token.symbol}</h1>
            <StateChip state={data.state} />
            <GradeChip grade={data.grade} />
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
          <span
            className={`px-3 py-1 rounded border font-mono ${
              isExpired
                ? "border-border bg-muted text-muted-foreground"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            Quote age: {ageSec}s {isExpired ? "(expired — refetch)" : ""}
          </span>
          <button
            type="button"
            onClick={() => refresh(tol)}
            disabled={loading}
            className="px-3 py-2 rounded bg-primary hover:bg-muted disabled:opacity-50 text-foreground font-medium transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
          >
            {loading ? "Quoting..." : "Refresh Quotes"}
          </button>
          <Link
            href={`/share/${encodeURIComponent(data.token.symbol)}/10000`}
            className="px-3 py-2 rounded border border-border bg-card hover:bg-muted text-foreground font-medium"
          >
            Share Card
          </Link>
        </div>
      </div>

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
          <div className="text-xs text-muted-foreground">Mid Gap vs Reference</div>
          <div className="mt-1 text-lg">
            <BpsCell bps={data.rawBasisBps} showDirection />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Usable Depth (T = {tol} bps)</div>
          <div className="mt-1 text-lg font-mono font-semibold text-foreground">
            {data.usableDepth.label}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Pool Reserve / 24h Vol</div>
          <div className="mt-1 text-lg font-mono text-foreground">
            {formatUsdCompact(data.reserveUsd)}{" "}
            <span className="text-xs text-muted-foreground">/ {formatUsdCompact(data.vol24Usd)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Historical Gap Z-Score</div>
          <div className="mt-1 text-sm font-mono text-foreground">
            {data.zScore.z !== null
              ? `z = ${data.zScore.z.toFixed(2)} (n=${data.zScore.n}) — ${data.zScore.label}`
              : `${data.zScore.label} (n=${data.zScore.n}/30)`}
          </div>
        </div>
      </div>

      {/* Tolerance Selector */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Round-trip tolerance (T):</span>
        {TOLERANCE_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => {
              setTol(opt);
              refresh(opt);
            }}
            className={`px-3 py-1 rounded border font-mono transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              tol === opt
                ? "border-border bg-card text-muted-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-card"
            }`}
          >
            {opt} bps
          </button>
        ))}
      </div>

      {/* Ladder Table */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Executable Size Ladder (Jupiter v1)</h2>
          <p className="text-xs text-muted-foreground">
            Simulated at slippageBps = 50; figures use quoted output amounts.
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
                <tr key={row.n}>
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
                      </td>
                    </>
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
        <h2 className="text-sm font-semibold text-foreground">Round-Trip Cost Curve vs Tolerance</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
              <XAxis dataKey="size" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} unit=" bps" />
              <Tooltip
                contentStyle={{ backgroundColor: "#0d131b", borderColor: "#334155", color: "#e2e8f0" }}
              />
              <ReferenceLine
                y={tol}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: `T=${tol} bps`, fill: "#f59e0b", fontSize: 11 }}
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
          <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
            {data.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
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
