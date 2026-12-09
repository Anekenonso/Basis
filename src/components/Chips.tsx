import type { Grade, State } from "@/lib/types";

const STATE_STYLES: Record<State, string> = {
  LIVE: "bg-primary/15 text-primary border-primary/40",
  INDICATIVE: "bg-primary/15 text-primary border-primary/40",
  STALE: "bg-orange-500/15 text-orange-300 border-orange-500/40",
  EXCLUDED: "bg-rose-500/15 text-rose-300 border-rose-500/40",
};

export function StateChip({ state }: { state: State }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${STATE_STYLES[state]}`}
    >
      {state}
    </span>
  );
}

const GRADE_STYLES: Record<Grade, string> = {
  A: "bg-primary/20 text-primary border-primary/40",
  B: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  C: "bg-primary/20 text-primary border-primary/40",
  X: "bg-muted text-muted-foreground border-slate-600",
};

export function GradeChip({ grade }: { grade: Grade }) {
  return (
    <span
      className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-mono font-semibold border ${GRADE_STYLES[grade]}`}
    >
      {grade}
    </span>
  );
}

export function BpsCell({ bps, showDirection = false }: { bps: number | null | undefined; showDirection?: boolean }) {
  if (bps === null || bps === undefined) {
    return <span className="text-muted-foreground font-mono">—</span>;
  }
  const sign = bps > 0 ? "+" : "";
  const pct = (bps / 100).toFixed(2);
  const color =
    bps > 150 || bps < -150
      ? "text-primary"
      : bps < 0
      ? "text-sky-300"
      : "text-foreground";
  const dir = showDirection ? (bps < 0 ? " below" : bps > 0 ? " above" : "") : "";

  return (
    <span className={`font-mono tabular-nums ${color}`}>
      {sign}
      {bps.toFixed(1)} bps{" "}
      <span className="text-muted-foreground text-[11px]">
        ({sign}
        {pct}%{dir})
      </span>
    </span>
  );
}

export function formatUsdCompact(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}
