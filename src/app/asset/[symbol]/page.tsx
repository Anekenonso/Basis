export const instant = false;
import Link from "next/link";
import { notFound } from "next/navigation";
import { BpsCell, formatUsdCompact, GradeChip, StateChip } from "@/components/Chips";
import { FreshnessLine, StaleSnapshotBanner } from "@/components/Freshness";
import { formatBpsWithPct } from "@/lib/freshness";
import { loadSnapshot } from "@/lib/snapshot";


export default async function AssetPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  const ticker = decodeURIComponent(symbol).toUpperCase();
  const { snapshot } = await loadSnapshot();

  const matches = Object.values(snapshot.tokens)
    .filter((t) => t.ticker.toUpperCase() === ticker)
    .sort((a, b) => {
      const aBuy = a.exec?.routeOk && a.exec.buyCostBps !== null ? a.exec.buyCostBps : 999999;
      const bBuy = b.exec?.routeOk && b.exec.buyCostBps !== null ? b.exec.buyCostBps : 999999;
      return aBuy - bBuy;
    });

  if (matches.length === 0) notFound();

  const executable = matches.filter((m) => m.state !== "EXCLUDED" && m.exec?.routeOk && m.exec.buyCostBps !== null);
  const best = executable[0] ?? null;
  const second = executable[1] ?? null;
  const marginBps =
    best?.exec?.buyCostBps !== null && best?.exec?.buyCostBps !== undefined && second?.exec?.buyCostBps !== null && second?.exec?.buyCostBps !== undefined
      ? second.exec.buyCostBps - best.exec.buyCostBps
      : null;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/radar" className="text-xs text-muted-foreground hover:underline">
          ← Back to Radar
        </Link>
        <h1 className="text-2xl font-semibold text-foreground mt-2">
          {ticker} — Solana Issuer Comparison
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Comparing {matches.length} tokenized representations at ${snapshot.refSize.toLocaleString("en-US")} reference size.
          Snapshot figures — each ticket re-quotes live and can differ.
        </p>
        <p className="text-xs text-muted-foreground mt-1 font-mono">
          <FreshnessLine
            updated={snapshot.updated}
            marketOpen={snapshot.market.open}
            lastCloseDate={snapshot.market.lastCloseDate}
          />
        </p>
      </div>

      <StaleSnapshotBanner
        updated={snapshot.updated}
        marketOpen={snapshot.market.open}
        lastCloseDate={snapshot.market.lastCloseDate}
      />

      {best && (
        <div className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm text-primary">
          Best venue at ${snapshot.refSize.toLocaleString("en-US")}:{" "}
          <strong>{best.symbol}</strong> ({best.issuerName}, Grade {best.grade})
          {marginBps !== null ? ` — ${formatBpsWithPct(marginBps)} cheaper than ${second!.symbol} (snapshot).` : "."}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-background text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Token / Issuer</th>
                <th className="px-3 py-3 font-medium">State</th>
                <th className="px-3 py-3 font-medium">Grade</th>
                <th className="px-3 py-3 font-medium">Mid Gap</th>
                <th className="px-3 py-3 font-medium">Buy Cost ($10K)</th>
                <th className="px-3 py-3 font-medium">Round Trip ($10K)</th>
                <th className="px-3 py-3 font-medium">Reserve</th>
                <th className="px-4 py-3 font-medium text-right">Ticket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {matches.map((t) => (
                <tr key={t.mint} className={best?.mint === t.mint ? "bg-primary/5" : ""}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-foreground">
                      {t.symbol}{" "}
                      {best?.mint === t.mint && (
                        <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-primary/20 text-primary border border-primary/40">
                          BEST
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{t.issuerName}</div>
                  </td>
                  <td className="px-3 py-3"><StateChip state={t.state} /></td>
                  <td className="px-3 py-3"><GradeChip grade={t.grade} /></td>
                  <td className="px-3 py-3"><BpsCell bps={t.rawBasisBps} /></td>
                  <td className="px-3 py-3">
                    {t.exec?.routeOk ? <BpsCell bps={t.exec.buyCostBps} /> : <span className="text-muted-foreground">Not quoted</span>}
                  </td>
                  <td className="px-3 py-3">
                    {t.exec?.routeOk ? <BpsCell bps={t.exec.roundTripBps} /> : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-3 py-3 font-mono text-muted-foreground">{formatUsdCompact(t.reserveUsd)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/ticket/${t.mint}`}
                      className="inline-flex items-center px-3 py-1 rounded bg-card hover:bg-muted text-foreground border border-border"
                    >
                      Open Ladder
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
