import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BpsCell, GradeChip, StateChip } from "@/components/Chips";
import { loadSnapshot } from "@/lib/snapshot";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string; size: string }>;
}): Promise<Metadata> {
  const { symbol, size } = await params;
  const decoded = decodeURIComponent(symbol);
  return {
    title: `${decoded} ($${Number(size).toLocaleString("en-US")}) — Basis Snapshot`,
    description: `Executable basis & round-trip cost for ${decoded} on Solana via Basis.`,
  };
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ symbol: string; size: string }>;
}) {
  const { symbol, size } = await params;
  const decoded = decodeURIComponent(symbol);
  const { snapshot } = await loadSnapshot();

  const tok = Object.values(snapshot.tokens).find(
    (t) => t.symbol.toLowerCase() === decoded.toLowerCase()
  );
  if (!tok) notFound();

  const notional = Number(size) || snapshot.refSize;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="rounded-2xl border border-border bg-[#111822] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Basis Share Card</div>
            <h1 className="text-2xl font-bold text-foreground mt-1">
              {tok.symbol} · ${notional.toLocaleString("en-US")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {tok.issuerName} · Underlying {tok.ticker}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StateChip state={tok.state} />
            <GradeChip grade={tok.grade} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border text-sm">
          <div>
            <div className="text-xs text-muted-foreground">Buy Cost ($10K ref)</div>
            <div className="mt-1"><BpsCell bps={tok.exec?.buyCostBps} /></div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Round Trip ($10K ref)</div>
            <div className="mt-1"><BpsCell bps={tok.exec?.roundTripBps} /></div>
          </div>
        </div>

        <div className="pt-3 border-t border-border text-xs text-muted-foreground flex items-center justify-between">
          <span>Snapshot: {new Date(snapshot.updated * 1000).toISOString().replace("T", " ").slice(0, 16)} UTC</span>
          <span>CoinGecko · Finnhub · Jupiter</span>
        </div>
      </div>

      <div className="flex justify-center gap-4 text-xs">
        <Link href={`/ticket/${tok.mint}`} className="text-sky-400 hover:underline">
          Open Live Ticket →
        </Link>
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          Back to Radar
        </Link>
      </div>
    </div>
  );
}
