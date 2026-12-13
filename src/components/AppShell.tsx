import Link from "next/link";
import { NavLink } from "@/components/NavLink";
import { MobileNav } from "@/components/MobileNav";

export function AppShell({ children }: { children: React.ReactNode }) {
return (
<div className="min-h-screen flex flex-col">
<header className="relative border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
<div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
<div className="flex items-center gap-6">
<Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
<span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground font-mono text-sm font-semibold">
B
</span>
<span className="text-primary">Basis</span>
</Link>
<nav aria-label="Primary" className="hidden md:flex items-center gap-4 text-sm text-muted-foreground">
<NavLink href="/radar">Radar</NavLink>
<NavLink href="/wallet">Wallet Exit</NavLink>
<NavLink href="/coverage">Coverage</NavLink>
<NavLink href="/methodology">Methodology</NavLink>
</nav>
</div>
<div className="hidden lg:block text-xs text-muted-foreground">
Solana Tokenized Equities
</div>
<MobileNav />
</div>
</header>

<main className="flex-1 max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-6 py-6">
{children}
</main>

<footer className="border-t border-border bg-background py-5 text-xs text-muted-foreground">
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
