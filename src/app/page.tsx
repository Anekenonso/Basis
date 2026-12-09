import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { TaglineReveal } from "@/components/TaglineReveal";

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
    q: "Is this arbitrage?",
    a: "No. Mint and redeem are not available to most users. Basis is a cost-of-exposure tool.",
  },
  {
    q: "Do I need a key or wallet?",
    a: "No. The radar works with no key and no wallet. Keys unlock the live ticket and wallet check.",
  },
  {
    q: "Where do quotes come from?",
    a: "Real Solana DEX routing. Holdings come from Solana RPC.",
  },
  {
    q: "Is this financial advice?",
    a: "No. Basis is a research tool. Numbers are indicative, not executable guarantees.",
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-20">
      {/* Hero */}
      <Reveal>
        <section className="space-y-6">
          <p className="text-xs text-muted-foreground">
            Solana tokenized equities
          </p>
          <h1
            className="text-4xl sm:text-6xl font-semibold tracking-tight max-w-[680px] bg-gradient-to-r from-white to-[#9B9B9B] bg-clip-text text-transparent"
            style={{ textWrap: "balance" }}
          >
            Know what holding a stock on Solana really costs
          </h1>
          <p
            className="text-base sm:text-lg text-muted-foreground max-w-[680px]"
            style={{ textWrap: "pretty" }}
          >
            Basis compares every tokenized stock and ETF to the real share price:
            executable cost at your size, a state and risk grade on every number,
            and what your current holdings would clear if sold now.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/radar"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] "
            >
              Open the Radar
            </Link>
            <Link
              href="/methodology"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-border text-foreground hover:bg-muted transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
            >
              Read the Methodology
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Live during US sessions. Real Solana DEX quotes. Data by CoinGecko API.
          </p>
        </section>
      </Reveal>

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
        <section className="space-y-4 rounded-2xl border border-border bg-card p-8">
          <h2 className="text-2xl sm:text-3xl font-semibold" style={{ textWrap: "balance" }}>
            Built for correctness
          </h2>
          <p className="text-muted-foreground max-w-2xl">
            Every figure carries a state and a grade with reasons. Tokens that fail unit checks are
            excluded and listed. Nothing is presented as arbitrage.
          </p>
        </section>
      </Reveal>

      {/* FAQ */}
      <Reveal>
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-semibold" style={{ textWrap: "balance" }}>
            FAQ
          </h2>
          <div className="space-y-4">
            {faq.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-border bg-card p-6">
                <summary className="cursor-pointer list-none font-semibold mb-2 select-none">
                  {f.q}
                  <span className="ml-auto text-muted-foreground transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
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