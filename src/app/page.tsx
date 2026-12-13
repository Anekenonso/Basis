import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { FaqAccordion } from "@/components/FaqAccordion";
import { TaglineReveal } from "@/components/TaglineReveal";
import { BpsCell, GradeChip, StateChip } from "@/components/Chips";
import { FreshnessLine, StaleSnapshotBanner } from "@/components/Freshness";
import { loadSnapshot } from "@/lib/snapshot";

export const instant = false;

const benefits = [
  {
    title: "Executable cost at your size",
    detail:
      "Real Solana DEX quotes at $500, $2k, $10k, $25k, $50k. A mid-price gap hides what a trade actually costs.",
  },
  {
    title: "State on every number",
    detail:
      "LIVE, INDICATIVE, STALE, or EXCLUDED. Indicative figures never mix into live rankings.",
  },
  {
    title: "Usable depth as a number",
    detail:
      "Largest size whose round trip stays inside your tolerance. Fragmented liquidity, quantified.",
  },
  {
    title: "Unit and corporate-action guard",
    detail:
      "Tokens that do not track one share are quarantined with a visible reason, not shown as a fake edge.",
  },
  {
    title: "Wallet exit check",
    detail:
      "Paste any Solana address. See what each held tokenized stock clears at versus the share price.",
  },
];

const faq = [
  {
    q: "What is a tokenized stock?",
    a: "An on-chain token that tracks a real share or ETF. Issuers differ in how they track it.",
  },
  {
    q: "What does LIVE mean?",
    a: "The US market is open and both the token and reference prices are fresh.",
  },
  {
    q: "What does INDICATIVE mean?",
    a: "The market is closed. Figures compare live token prices with the last official close.",
  },
  {
    q: "Why are some tokens excluded?",
    a: "Unit or data problems. Each excluded token lists its reason on the Coverage page.",
  },
  {
    q: "Can I profit from the price gap?",
    a: "No. Mint and redeem are not available to most users. Basis is a cost-of-exposure tool.",
  },
  {
    q: "Do I need a key or wallet?",
    a: "No. You never need your own API key, and nothing connects to or signs with your wallet. Data-provider keys run server-side; the wallet check is paste-an-address and read-only.",
  },
  {
    q: "Why does a ticket differ from the radar?",
    a: "The radar shows the collector snapshot at a $10K reference size. A ticket re-quotes live when you open it, so its numbers are from a later moment and can differ. Both are labelled snapshot or live.",
  },
  {
    q: "Where do quotes come from?",
    a: "Executable quotes come from Solana DEX routing via Jupiter; token and pool data from the CoinGecko API; the US share reference and market state from Finnhub. Holdings come from Solana RPC.",
  },
  {
    q: "Is this financial advice?",
    a: "No. Basis is a research tool. Numbers are indicative, not executable guarantees.",
  },
];

export default async function LandingPage() {
  const { snapshot } = await loadSnapshot();
  const tracked = Object.values(snapshot.tokens).filter((t) => t.state !== "EXCLUDED");
  const quoted = tracked
    .filter((t) => t.exec?.routeOk)
    .sort((a, b) => (b.reserveUsd ?? 0) - (a.reserveUsd ?? 0));
  const proofRows = quoted.slice(0, 4);

  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl px-0 py-8 sm:px-6 sm:py-12 space-y-14 sm:space-y-20">
      {/* Hero — rendered immediately, no fade-in: the headline and proof
          panel must be legible on first paint. */}
      <section className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-6">
          <p className="text-xs text-muted-foreground">
            Solana tokenized equities
          </p>
          <h1
            className="text-4xl sm:text-6xl font-semibold tracking-tight max-w-[680px] text-foreground"
            style={{ textWrap: "balance" }}
          >
            Know what holding a stock on Solana{" "}
            <span className="text-primary">really costs</span>
          </h1>
          <p
            className="text-base sm:text-lg text-muted-foreground max-w-[680px]"
            style={{ textWrap: "pretty" }}
          >
            Basis compares tracked Solana tokenized stocks and ETFs to the real share price:
            executable cost at your size, a state and risk grade on every number,
            and what your current holdings would clear if sold now.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/radar"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity duration-200"
            >
              Open the Radar
            </Link>
            <Link
              href="/methodology"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-border text-foreground hover:bg-muted transition-colors duration-200"
            >
              Read the Methodology
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Live during US sessions. Real Solana DEX quotes. Data by CoinGecko API.
            No key, no wallet connection.
          </p>
        </div>

        {/* Live proof from the latest collector snapshot */}
        <div className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Latest snapshot proof
            </h2>
            <span className="text-xs font-mono text-muted-foreground">
              <FreshnessLine
                updated={snapshot.updated}
                marketOpen={snapshot.market.open}
                lastCloseDate={snapshot.market.lastCloseDate}
              />
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-border bg-background px-2 py-3">
              <div className="text-xl font-semibold font-mono text-foreground">{tracked.length}</div>
              <div className="text-xs text-muted-foreground">tracked</div>
            </div>
            <div className="rounded-xl border border-border bg-background px-2 py-3">
              <div className="text-xl font-semibold font-mono text-foreground">{quoted.length}</div>
              <div className="text-xs text-muted-foreground">quoted at $10K</div>
            </div>
            <div className="rounded-xl border border-border bg-background px-2 py-3">
              <div className="text-xl font-semibold font-mono text-foreground">{snapshot.excluded.length}</div>
              <div className="text-xs text-muted-foreground">quarantined</div>
            </div>
          </div>
          {proofRows.length > 0 ? (
            <ul className="divide-y divide-border">
              {proofRows.map((t) => (
                <li key={t.mint} className="py-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs">
                  <span className="min-w-0">
                    <Link href={`/ticket/${t.mint}`} className="font-semibold text-foreground hover:underline">
                      {t.symbol}
                    </Link>{" "}
                    <span className="text-muted-foreground">{t.issuerName}</span>
                  </span>
                  <span className="flex flex-wrap items-center justify-end gap-2">
                    <span className="text-muted-foreground">buy $10K</span>
                    <BpsCell bps={t.exec?.buyCostBps} />
                    <StateChip state={t.state} />
                    <GradeChip grade={t.grade} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No executable $10K quotes in the latest snapshot yet.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Snapshot figures at the $10K reference size
            {!snapshot.market.open && snapshot.market.lastCloseDate
              ? `, INDICATIVE vs the last US close (${snapshot.market.lastCloseDate})`
              : ""}
            . Open a ticket for a live re-quote at your size.
          </p>
        </div>
      </section>

      <StaleSnapshotBanner
        updated={snapshot.updated}
        marketOpen={snapshot.market.open}
        lastCloseDate={snapshot.market.lastCloseDate}
      />

      {/* Tagline reveal */}
      <Reveal>
        <section className="space-y-2">
          <TaglineReveal
            lines={["Mid-price gaps hide what a trade costs.", "Basis shows the real number, and whether to trust it."]}
          />
        </section>
      </Reveal>

      {/* Benefits */}
      <Reveal>
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-semibold" style={{ textWrap: "balance" }}>
            Why Basis
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map((b) => (
              <div key={b.title} className="rounded-2xl border border-border bg-card p-6">
                <h3 className="text-base font-semibold mb-2">{b.title}</h3>
                <p className="text-sm text-muted-foreground">{b.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {/* How it works */}
      <Reveal>
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-semibold" style={{ textWrap: "balance" }}>
            How it works
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {["Pick a tokenized stock", "See gap, ladder, and grade", "Paste a wallet for the exit check"].map(
              (s, i) => (
                <li key={s} className="rounded-2xl border border-border bg-card p-6">
                  <span className="text-sm text-muted-foreground">Step {i + 1}</span>
                  <p className="mt-2 font-semibold">{s}</p>
                </li>
              )
            )}
          </ol>
        </section>
      </Reveal>

      {/* Proof */}
      <Reveal>
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-8">
          <h2 className="text-2xl sm:text-3xl font-semibold" style={{ textWrap: "balance" }}>
            Built for correctness
          </h2>
          <p className="text-muted-foreground max-w-2xl">
            Every figure carries a state and a grade with reasons. Tokens that fail unit checks are
            excluded and listed. Nothing is presented as a guaranteed profit.
          </p>
        </section>
      </Reveal>

      {/* FAQ */}
      <Reveal>
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-semibold" style={{ textWrap: "balance" }}>
            FAQ
          </h2>
          <FaqAccordion items={faq} />
        </section>
      </Reveal>

      {/* Final CTA */}
      <Reveal>
        <section className="text-center space-y-6 py-12">
          <h2 className="text-3xl sm:text-5xl font-semibold" style={{ textWrap: "balance" }}>
            Check what your position really costs
          </h2>
          <Link
            href="/radar"
            className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] "
          >
            Open the Radar
          </Link>
        </section>
      </Reveal>

      {/* Footer */}
      <footer className="border-t border-border pt-6 text-sm text-muted-foreground space-y-2">
        <p>
          Data by{" "}
          <a href="https://www.coingecko.com" className="underline" target="_blank" rel="noreferrer">
            CoinGecko API
          </a>
          . Quotes from Solana DEX routing. Not financial advice.
        </p>
        <p>
          <Link href="/methodology" className="underline">Methodology</Link>
          {" · "}
          <Link href="/coverage" className="underline">Coverage</Link>
        </p>
      </footer>
    </main>
  );
}