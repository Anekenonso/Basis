import Link from "next/link";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 bg-[#0d131b]/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-white">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-emerald-500/20 text-emerald-400 font-mono text-xs border border-emerald-500/40">
                B
              </span>
              <span>Basis</span>
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-4 text-sm text-slate-300">
              <Link href="/" className="hover:text-white transition-colors">
                Radar
              </Link>
              <Link href="/wallet" className="hover:text-white transition-colors">
                Wallet Exit
              </Link>
              <Link href="/coverage" className="hover:text-white transition-colors">
                Coverage
              </Link>
              <Link href="/methodology" className="hover:text-white transition-colors">
                Methodology
              </Link>
            </nav>
          </div>
          <div className="hidden sm:block text-xs text-slate-400">
            Solana Tokenized Equities
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>

      <footer className="border-t border-slate-800 bg-[#0d131b] py-5 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            Data by CoinGecko API · Derived basis &amp; US market state via Finnhub · Executable quotes via Jupiter
          </p>
          <p>
            Quotes are simulations at one instant. Excludes Solana network/priority fees &amp; issuer mint/redeem fees. Not financial advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
