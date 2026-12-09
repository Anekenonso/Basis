"use client";

import "@solana/wallet-adapter-react-ui/styles.css";
import { ConnectionProvider, useWallet, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider, WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { WalletExitResponse } from "@/lib/types";
import { BpsCell, GradeChip, StateChip } from "./Chips";

function WalletInner({ demoWallet }: { demoWallet: string }) {
  const { publicKey } = useWallet();
  const [addressInput, setAddressInput] = useState("");
  const address = addressInput || publicKey?.toBase58() || "";
  const [sellPct, setSellPct] = useState<25 | 50 | 100>(100);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WalletExitResponse | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  async function runScan(targetAddress = address, pct = sellPct) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: targetAddress.trim(), sellPct: pct }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResult(null);
        setError(json.error || "Failed to scan wallet");
        return;
      }
      setResult(json as WalletExitResponse);
    } catch {
      setResult(null);
      setError("RPC unavailable, try again");
    } finally {
      setLoading(false);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Wallet Exit Check</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Read-only check: no signatures, no transactions, no stored addresses. See what selling your tokenized stocks would clear in USDC right now.
          </p>
        </div>
        <WalletMultiButton />
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Paste any public Solana address (base58)..."
            aria-label="Solana wallet address"
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-border"
          />
          <button
            type="button"
            onClick={() => runScan(address, sellPct)}
            disabled={loading || !address.trim()}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-muted disabled:opacity-50 text-sm font-medium text-foreground transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
          >
            {loading ? "Scanning..." : "Check my positions"}
          </button>
          <button
            type="button"
            onClick={() => {
              setAddressInput(demoWallet);
              runScan(demoWallet, sellPct);
            }}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-border bg-card hover:bg-muted text-sm font-medium text-foreground transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
          >
            Try demo wallet
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">Exit simulation size:</span>
          {([25, 50, 100] as const).map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => {
                setSellPct(pct);
                if (address.trim()) runScan(address, pct);
              }}
              className={`px-3 py-1 rounded border font-mono ${
                sellPct === pct
                  ? "border-border bg-card text-muted-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-card"
              }`}
            >
              Sell {pct}%
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground">
          {error}
        </div>
      )}

      {result && !result.market.open && (
        <div className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-xs text-primary">
          Market closed ({result.market.session}): exit gap figures are INDICATIVE against the last regular close.
        </div>
      )}

      {result && result.rows.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No tokenized stocks found in this wallet ({result.counts.held} other SPL/Token-2022 accounts scanned).
        </div>
      )}

      {result && result.rows.length > 0 && (
        <section className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="text-muted-foreground">
              Showing <strong>{result.rows.length}</strong> in-scope holdings ({sellPct}% exit) ·{" "}
              {result.counts.dust} dust (&lt;$5) skipped ·{" "}
              {result.counts.held} total token accounts scanned
              {result.counts.capped ? " (capped at top 20 by value)" : ""}
            </div>
            <button
              type="button"
              onClick={() => setSortAsc((v) => !v)}
              className="text-muted-foreground hover:underline self-start sm:self-auto"
            >
              Sort by Exit Gap ({sortAsc ? "lowest first" : "highest first"})
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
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
                      {r.valueMidUsd !== null ? `$${r.valueMidUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}` : "—"}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-foreground font-medium">
                      {r.routeOk && r.exitUsd !== null
                        ? `$${r.exitUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
                        : r.note ?? "not executable right now"}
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
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link href={`/ticket/${r.mint}`} className="text-muted-foreground hover:underline">
                        Ticket
                      </Link>
                      <a
                        href={`https://jup.ag/swap/${r.mint}-USDC`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-muted-foreground hover:text-foreground underline"
                      >
                        Open in Jupiter
                      </a>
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

export function WalletPanel({ demoWallet }: { demoWallet: string }) {
  const wallets = useMemo(() => [], []);
  return (
    <ConnectionProvider endpoint="https://api.mainnet-beta.solana.com">
      <WalletProvider wallets={wallets} autoConnect={false}>
        <WalletModalProvider>
          <WalletInner demoWallet={demoWallet} />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
