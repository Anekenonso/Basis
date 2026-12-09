import Link from "next/link";

export function Hero() {
  return (
    <section className="glass-card p-8 sm:p-12 mb-8 animate-fade-up">
      <p className="text-xs text-muted-foreground mb-3">
        Solana tokenized equities
      </p>
      <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground mb-4">
        What does stock exposure on Solana <span className="text-primary">really cost</span>?
      </h1>
      <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mb-6">
        Gap to the share price, executable cost at your size, and a state and risk grade on every number.
        Live quotes, honest states, no hype.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/"
          className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity"
        >
          Open the Radar
        </Link>
        <Link
          href="/methodology"
          className="inline-flex items-center justify-center px-5 py-3 rounded-lg border border-border text-foreground hover:bg-muted transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
        >
          Read the Methodology
        </Link>
      </div>
    </section>
  );
}