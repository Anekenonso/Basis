import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BpsCell, GradeChip, StateChip } from "@/components/Chips";
import { FreshnessLine, StaleSnapshotBanner } from "@/components/Freshness";
import ShareCardActions from "@/components/ShareCardActions";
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
    <div className="mx-auto w-full min-w-0 max-w-xl space-y-6 px-4 sm:px-0">
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs text-muted-foreground">
            Basis Share Card · snapshot figure, not a live quote
          </div>
            <h1 className="text-2xl font-semibold text-foreground mt-1">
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

        <div className="pt-3 border-t border-border text-xs text-muted-foreground flex items-center justify-between gap-3">
          <FreshnessLine
            updated={snapshot.updated}
            marketOpen={snapshot.market.open}
            lastCloseDate={snapshot.market.lastCloseDate}
          />
          <span className="text-right">Basis · basis-beryl.vercel.app<br />CoinGecko · Finnhub · Jupiter</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Figures are from the collector snapshot at the $10K reference size
          {!snapshot.market.open && snapshot.market.lastCloseDate
            ? `, INDICATIVE vs the last US close (${snapshot.market.lastCloseDate})`
            : ""}
          . Open the live ticket to re-quote now — it can differ.
        </p>
      </div>

      <ShareCardActions
        title={`${tok.symbol} · $${notional.toLocaleString("en-US")} — Basis`}
        text={`What does ${tok.symbol} really cost to exit at $${notional.toLocaleString("en-US")}? Executable basis, grade and state on Basis — basis-beryl.vercel.app`}
        path={`/share/${encodeURIComponent(tok.symbol)}/${notional}`}
        imageName={`basis-${tok.symbol}-${notional}.png`}
      />

      <StaleSnapshotBanner
        updated={snapshot.updated}
        marketOpen={snapshot.market.open}
        lastCloseDate={snapshot.market.lastCloseDate}
      />

      <div className="flex justify-center gap-4 text-xs">
        <Link href={`/ticket/${tok.mint}`} className="text-muted-foreground hover:underline">
          Open Live Ticket →
        </Link>
        <Link href="/radar" className="text-muted-foreground hover:text-foreground">
          Back to Radar
        </Link>
      </div>
    </div>
  );
}
