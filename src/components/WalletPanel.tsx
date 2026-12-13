"use client";

import { ConnectionProvider, useWallet, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider, WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { WalletExitResponse, WalletExitRow, WalletProgressEvent } from "@/lib/types";
import { summarizeWalletRows } from "@/lib/wallet-summary";
import { BpsCell, GradeChip, StateChip } from "./Chips";

type SellPct = 25 | 50 | 100;
type ScanTarget = { kind: "address"; address: string } | { kind: "demo" };
type Phase = "idle" | "reading" | "quoting";

function fmtUsd(n: number): string {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function RowLinks({ row }: { row: WalletExitRow }) {
  return (
    <span className="inline-flex flex-wrap gap-x-3 gap-y-1">
      <Link href={`/ticket/${row.mint}`} className="text-muted-foreground hover:underline">
        Ticket
      </Link>
      <a
        href={`https://jup.ag/swap/${row.mint}-USDC`}
        target="_blank"
        rel="noreferrer"
        className="text-muted-foreground hover:text-foreground underline"
      >
        Open in Jupiter
      </a>
    </span>
  );
}

function ClearCell({ row }: { row: WalletExitRow }) {
  if (row.routeOk && row.exitUsd !== null) {
    return <span className="font-mono tabular-nums text-foreground font-medium">{fmtUsd(row.exitUsd)}</span>;
  }
  return <span className="text-muted-foreground">{row.note ?? "not executable right now"}</span>;
}

function WalletInner() {
  const { publicKey } = useWallet();
  const [addressInput, setAddressInput] = useState("");
  const address = addressInput || publicKey?.toBase58() || "";
  const [sellPct, setSellPct] = useState<SellPct>(100);
  const [phase, setPhase] = useState<Phase>("idle");
  const [quoted, setQuoted] = useState(0);
  const [quoteTotal, setQuoteTotal] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WalletExitResponse | null>(null);
  /** Sell % the visible rows were quoted at; differs from sellPct while requoting. */
  const [resultPct, setResultPct] = useState<SellPct | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const requestRef = useRef(0);
  const lastTargetRef = useRef<ScanTarget | null>(null);

  const loading = phase !== "idle";
  const stale = loading && result !== null && resultPct !== null && resultPct !== sellPct;

  useEffect(() => {
    if (!loading) return;
    const started = Date.now();
    const id = setInterval(() => setElapsedSec(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(id);
  }, [loading]);

  async function runScan(target: ScanTarget, pct: SellPct) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = ++requestRef.current;
    lastTargetRef.current = target;
    setError(null);
    setPhase("reading");
    setElapsedSec(0);
    setQuoted(0);
    setQuoteTotal(0);
    // Previous rows stay visible but dimmed (see `stale`) until the first
    // row of the new scan arrives; they are never relabelled as the new %.

    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          target.kind === "demo"
            ? { demo: true, sellPct: pct, stream: true }
            : { address: target.address.trim(), sellPct: pct, stream: true }
        ),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error || "Failed to scan wallet");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let partial: WalletExitResponse | null = null;

      const handle = (event: WalletProgressEvent) => {
        if (requestRef.current !== requestId) return;
        if (event.type === "phase" && event.phase === "quoting") {
          setPhase("quoting");
          setQuoteTotal(event.total);
          partial = {
            address: event.address,
            scannedAt: Math.floor(Date.now() / 1000),
            sellPct: event.sellPct,
            market: event.market,
            rows: [],
            counts: event.counts,
            simulation: event.simulation,
            notes: event.simulation ? [event.simulation.note] : [],
          };
          setResult(partial);
          setResultPct(pct);
        } else if (event.type === "row") {
          setQuoted(event.index + 1);
          if (partial) {
            partial = { ...partial, rows: [...partial.rows, event.row] };
            setResult(partial);
          }
        } else if (event.type === "done") {
          setResult(event.result);
          setResultPct(pct);
        } else if (event.type === "error") {
          throw new Error(event.error);
        }
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line.trim()) handle(JSON.parse(line) as WalletProgressEvent);
        }
      }
      if (buffer.trim()) handle(JSON.parse(buffer) as WalletProgressEvent);
    } catch (err) {
      if (controller.signal.aborted || requestRef.current !== requestId) return;
      setResult(null);
      setResultPct(null);
      setError(err instanceof Error ? err.message : "RPC unavailable, try again");
    } finally {
      if (requestRef.current === requestId) setPhase("idle");
    }
  }

  function cancelScan() {
    abortRef.current?.abort();
    requestRef.current++;
    setPhase("idle");
  }

  function chooseSellPct(pct: SellPct) {
    setSellPct(pct);
    const target =
      lastTargetRef.current ??
      (address.trim() ? ({ kind: "address", address } as ScanTarget) : null);
    // Only requote when there is something on screen or a scan in flight;
    // otherwise the choice simply applies to the next scan.
    if (target && (result !== null || loading)) {
      void runScan(target, pct);
    }
  }

  const sortedRows = useMemo(() => {
    if (!result) return [];
    return [...result.rows].sort((a, b) => {
      const av = a.exitGapBps ?? 999999;
      const bv = b.exitGapBps ?? 999999;
      return sortAsc ? av - bv : bv - av;
    });
  }, [result, sortAsc]);

  const summary = useMemo(
    () => (result && result.rows.length > 0 ? summarizeWalletRows(result.rows) : null),
    [result]
  );
  const partialSummary = loading && phase === "quoting" && quoted < quoteTotal;

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-foreground">Wallet Exit Check</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Read-only check: no signatures, no transactions, no stored addresses. See what selling your tokenized stocks would clear in USDC right now.
          </p>
        </div>
        <div className="shrink-0">
          <WalletMultiButton />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row gap-3 min-w-0">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Paste any public Solana address (base58)..."
            aria-label="Solana wallet address"
            className="flex-1 min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-border"
          />
          <button
            type="button"
            onClick={() => void runScan({ kind: "address", address }, sellPct)}
            disabled={!address.trim()}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-muted disabled:opacity-50 text-sm font-medium text-primary-foreground transition-colors duration-200"
          >
            Check my positions
          </button>
          <button
            type="button"
            onClick={() => {
              setAddressInput("");
              void runScan({ kind: "demo" }, sellPct);
            }}
            className="px-4 py-2 rounded-lg border border-border bg-card hover:bg-muted text-sm font-medium text-foreground transition-colors duration-200"
          >
            Try demo simulation
          </button>
          {loading && (
            <button
              type="button"
              onClick={cancelScan}
              className="px-4 py-2 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-muted-foreground transition-colors duration-200"
            >
              Cancel
            </button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          The demo is a capped simulation, not a real wallet exit: up to 8 verified
          positions held by a public whale-scale wallet, each capped at $2,500 mid
          value before the sell % is applied, quoted live on Jupiter. Paste any
          address (including that wallet) to scan real positions uncapped.
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="Exit simulation size">
          <span className="text-muted-foreground">Exit simulation size:</span>
          {([25, 50, 100] as const).map((pct) => {
            const selected = sellPct === pct;
            return (
              <button
                key={pct}
                type="button"
                aria-pressed={selected}
                onClick={() => chooseSellPct(pct)}
                className={`px-3 py-1.5 rounded border font-mono transition-colors duration-200 ${
                  selected
                    ? "border-primary bg-primary text-primary-foreground font-semibold"
                    : "border-border bg-background text-muted-foreground hover:bg-card hover:text-foreground"
                }`}
              >
                {selected ? "✓ " : ""}Sell {pct}%
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className={phase === "reading" ? "text-primary font-medium" : ""}>
                1. Reading holdings (SPL + Token-2022 RPC)
              </span>
              <span aria-hidden="true">→</span>
              <span className={phase === "quoting" ? "text-primary font-medium" : ""}>
                2. Quoting exits on Jupiter
                {phase === "quoting" && quoteTotal > 0 ? ` (${quoted}/${quoteTotal})` : ""}
              </span>
              <span className="font-mono tabular-nums">{elapsedSec}s</span>
            </div>
            <div
              className="h-1.5 rounded bg-muted overflow-hidden"
              role="progressbar"
              aria-label={phase === "reading" ? "Reading holdings" : "Quoting exits"}
              aria-valuemin={0}
              aria-valuemax={phase === "quoting" && quoteTotal > 0 ? quoteTotal : undefined}
              aria-valuenow={phase === "quoting" ? quoted : undefined}
            >
              <div
                className={`h-full bg-primary transition-all duration-300 ${
                  phase === "reading" ? "w-1/4 animate-pulse" : ""
                }`}
                style={
                  phase === "quoting" && quoteTotal > 0
                    ? { width: `${Math.max(4, (quoted / quoteTotal) * 100)}%` }
                    : undefined
                }
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Quotes are paced to respect Jupiter rate limits, so a wallet with many
              positions can take 20 seconds or more. Rows appear as each quote lands.
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground" role="alert">
          {error}
        </div>
      )}

      {result?.simulation && (
        <div className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-xs text-primary space-y-1">
          <p className="font-semibold">Demo simulation — capped at $2,500 per position</p>
          <p>{result.simulation.selection}</p>
          <p>{result.simulation.note}</p>
        </div>
      )}

      {result && !result.market.open && (
        <div className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-xs text-primary">
          Market closed ({result.market.session}): exit gap figures are INDICATIVE against the last regular close.
        </div>
      )}

      {stale && (
        <div className="rounded-xl border border-border bg-muted px-4 py-3 text-xs text-muted-foreground" role="status">
          Requoting at {sellPct}% — the dimmed figures below are the previous {resultPct}% results.
        </div>
      )}

      {result && result.rows.length === 0 && !loading && (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No tokenized stocks found in this wallet ({result.counts.held} other SPL/Token-2022 accounts scanned).
        </div>
      )}

      {summary && result && (
        <section
          aria-label="Portfolio summary"
          className={`grid grid-cols-2 lg:grid-cols-4 gap-3 transition-opacity duration-200 ${stale ? "opacity-50" : ""}`}
        >
          <div className="rounded-xl border border-border bg-card p-4 min-w-0">
            <p className="text-xs text-muted-foreground">
              Mid value ({resultPct}% slice){partialSummary ? " — so far" : ""}
            </p>
            <p className="mt-1 font-mono tabular-nums text-lg text-foreground break-all">
              {fmtUsd(summary.midTotalUsd)}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 min-w-0">
            <p className="text-xs text-muted-foreground">
              Clearable in USDC{partialSummary ? " — so far" : ""}
            </p>
            <p className="mt-1 font-mono tabular-nums text-lg text-foreground break-all">
              {fmtUsd(summary.clearableTotalUsd)}
            </p>
            <p className="text-xs text-muted-foreground">
              {summary.executableCount}/{summary.rowCount} positions executable
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 min-w-0">
            <p className="text-xs text-muted-foreground">Slippage vs mid (executable rows)</p>
            <p className="mt-1 font-mono tabular-nums text-lg text-foreground break-all">
              {summary.slippageBps === null
                ? "—"
                : `${summary.slippageUsd >= 0 ? "−" : "+"}${fmtUsd(Math.abs(summary.slippageUsd))}`}
            </p>
            <p className="text-xs text-muted-foreground">
              {summary.slippageBps === null
                ? "nothing executable yet"
                : `${summary.slippageBps.toFixed(1)} bps of ${fmtUsd(summary.executableMidUsd)} mid`}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 min-w-0">
            <p className="text-xs text-muted-foreground">Not executable right now</p>
            <p className="mt-1 font-mono tabular-nums text-lg text-foreground break-all">
              {fmtUsd(summary.notExecutableMidUsd)}
            </p>
            <p className="text-xs text-muted-foreground">mid value with no route at this size</p>
          </div>
        </section>
      )}

      {result && result.rows.length > 0 && (
        <section
          aria-busy={loading}
          className={`rounded-xl border border-border bg-card overflow-hidden min-w-0 transition-opacity duration-200 ${stale ? "opacity-50" : ""}`}
        >
          <div className="px-4 py-3 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="text-muted-foreground min-w-0">
              Showing <strong>{result.rows.length}</strong>
              {loading && quoteTotal > result.rows.length ? ` of ${quoteTotal}` : ""} in-scope
              holdings ({resultPct}% exit) · {result.counts.dust} dust (&lt;$5) skipped ·{" "}
              {result.counts.held} total token accounts scanned
              {result.simulation
                ? " · demo simulation capped at $2,500/position"
                : result.counts.capped
                  ? " (capped at top 20 by value)"
                  : ""}
            </div>
            <button
              type="button"
              onClick={() => setSortAsc((v) => !v)}
              className="text-muted-foreground hover:underline self-start sm:self-auto shrink-0"
            >
              Sort by Exit Gap ({sortAsc ? "lowest first" : "highest first"})
            </button>
          </div>

          {/* Card list on small screens: no horizontal scrolling needed. */}
          <ul className="md:hidden divide-y divide-slate-800/70">
            {sortedRows.map((r) => (
              <li key={r.mint} className="px-4 py-3 space-y-2 text-xs min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground break-all">{r.symbol}</div>
                    <div className="text-muted-foreground">{r.issuerName}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StateChip state={r.state} />
                    <GradeChip grade={r.grade} />
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
                  <dt className="text-muted-foreground">Qty (UI scaled)</dt>
                  <dd className="font-mono tabular-nums text-foreground text-right break-all">
                    {r.qty.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                  </dd>
                  <dt className="text-muted-foreground">Mid value</dt>
                  <dd className="font-mono tabular-nums text-muted-foreground text-right">
                    {r.valueMidUsd !== null ? fmtUsd(r.valueMidUsd) : "—"}
                  </dd>
                  <dt className="text-muted-foreground">Clear in USDC</dt>
                  <dd className="text-right">
                    <ClearCell row={r} />
                  </dd>
                  <dt className="text-muted-foreground">Exit gap vs ref</dt>
                  <dd className="text-right">
                    <BpsCell bps={r.exitGapBps} showDirection />
                  </dd>
                  <dt className="text-muted-foreground">Impact vs mid</dt>
                  <dd className="text-right">
                    <BpsCell bps={r.exitImpactBps} />
                  </dd>
                </dl>
                <RowLinks row={r} />
              </li>
            ))}
          </ul>

          {/* Table on md+; the wrapper scrolls internally, never the page. */}
          <div className="hidden md:block overflow-x-auto max-w-full">
            <table className="w-full min-w-[900px] text-left text-xs whitespace-nowrap">
              <thead className="bg-background text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-medium">Token / Issuer</th>
                  <th className="px-3 py-3 font-medium">Qty (UI scaled)</th>
                  <th className="px-3 py-3 font-medium">Mid Value</th>
                  <th className="px-3 py-3 font-medium">Clear in USDC</th>
                  <th className="px-3 py-3 font-medium">Exit Gap vs Ref</th>
                  <th className="px-3 py-3 font-medium">Impact vs Mid</th>
                  <th className="px-3 py-3 font-medium">State / Grade</th>
                  <th className="px-4 py-3 font-medium text-right">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {sortedRows.map((r) => (
                  <tr key={r.mint} className="hover:bg-card">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">{r.symbol}</div>
                      <div className="text-xs text-muted-foreground">{r.issuerName}</div>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-foreground">
                      {r.qty.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
                      {r.valueMidUsd !== null ? fmtUsd(r.valueMidUsd) : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <ClearCell row={r} />
                    </td>
                    <td className="px-3 py-3">
                      <BpsCell bps={r.exitGapBps} showDirection />
                    </td>
                    <td className="px-3 py-3">
                      <BpsCell bps={r.exitImpactBps} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <StateChip state={r.state} />
                        <GradeChip grade={r.grade} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RowLinks row={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export function WalletPanel() {
  const wallets = useMemo(() => [], []);
  return (
    <ConnectionProvider endpoint="https://api.mainnet-beta.solana.com">
      <WalletProvider wallets={wallets} autoConnect={false}>
        <WalletModalProvider>
          <WalletInner />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
