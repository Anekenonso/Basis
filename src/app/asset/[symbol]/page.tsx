import Link from "next/link";
import { notFound } from "next/navigation";
import { BpsCell, formatUsdCompact, GradeChip, StateChip } from "@/components/Chips";
import { loadSnapshot } from "@/lib/snapshot";

export const instant = false;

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
        <Link href="/" className="text-xs text-sky-400 hover:underline">
          ← Back to Radar
        </Link>
        <h1 className="text-2xl font-semibold text-white mt-2">
          {ticker} — Solana Issuer Comparison
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Comparing {matches.length} tokenized representations at ${snapshot.refSize.toLocaleString("en-US")} reference size.
        </p>
      </div>

      {best && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          Best venue at ${snapshot.refSize.toLocaleString("en-US")}:{" "}
          <strong>{best.symbol}</strong> ({best.issuerName}, Grade {best.grade})
          {marginBps !== null ? ` — ${marginBps.toFixed(1)} bps cheaper than ${second!.symbol}.` : "."}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-[#111822] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-[#0d131b] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-2.5 font-medium">Token / Issuer</th>
                <th className="px-3 py-2.5 font-medium">State</th>
                <th className="px-3 py-2.5 font-medium">Grade</th>
                <th className="px-3 py-2.5 font-medium">Mid Gap</th>
                <th className="px-3 py-2.5 font-medium">Buy Cost ($10K)</th>
                <th className="px-3 py-2.5 font-medium">Round Trip ($10K)</th>
                <th className="px-3 py-2.5 font-medium">Reserve</th>
                <th className="px-4 py-2.5 font-medium text-right">Ticket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {matches.map((t) => (
                <tr key={t.mint} className={best?.mint === t.mint ? "bg-emerald-500/5" : ""}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-white">
                      {t.symbol}{" "}
                      {best?.mint === t.mint && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          BEST
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400">{t.issuerName}</div>
                  </td>
                  <td className="px-3 py-3"><StateChip state={t.state} /></td>
                  <td className="px-3 py-3"><GradeChip grade={t.grade} /></td>
                  <td className="px-3 py-3"><BpsCell bps={t.rawBasisBps} /></td>
                  <td className="px-3 py-3">
                    {t.exec?.routeOk ? <BpsCell bps={t.exec.buyCostBps} /> : <span className="text-slate-500">Not quoted</span>}
                  </td>
                  <td className="px-3 py-3">
                    {t.exec?.routeOk ? <BpsCell bps={t.exec.roundTripBps} /> : <span className="text-slate-500">—</span>}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-300">{formatUsdCompact(t.reserveUsd)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/ticket/${t.mint}`}
                      className="inline-flex items-center px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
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
