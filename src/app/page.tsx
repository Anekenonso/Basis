import Link from "next/link";
import { Reveal } from "@/components/Reveal";

export default function WelcomePage() {
  return (
    <div className="space-y-10">
      <Reveal>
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
      </Reveal>

    </div>
  );
}