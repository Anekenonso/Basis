import Link from "next/link";

const tiles = [
  { href: "/radar", title: "Radar", desc: "Executable basis across issuers, with state and grade." },
  { href: "/asset/NVDA", title: "Asset", desc: "Compare issuers at your size, cheapest marked." },
  { href: "/wallet", title: "Wallet Exit", desc: "What your holdings would clear at today." },
  { href: "/coverage", title: "Coverage", desc: "Excluded tokens and the reasons." },
  { href: "/methodology", title: "Methodology", desc: "Formulas, states, grades, limits." },
];

export default function WelcomePage() {
  return (
    <div className="space-y-10">
      <section className="card-3d p-10 sm:p-16 text-center animate-fade-up">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Basis</p>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-foreground mb-4">
          What does stock exposure on Solana <span className="text-primary">really cost</span>?
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Gap to the share price, executable cost at your size, and a state and risk grade on every number.
        </p>
        <Link
          href="/radar"
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-primary/40"
        >
          Enter the Radar
        </Link>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className="card-3d p-6 block hover:scale-[1.02] transition-transform">
            <h2 className="text-lg font-semibold text-foreground mb-1">{t.title}</h2>
            <p className="text-sm text-muted-foreground">{t.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}