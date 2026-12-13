const STATE_STYLES: Record<string, string> = {
  LIVE: "bg-primary/15 text-primary border-primary/40",
  INDICATIVE: "bg-primary/15 text-primary border-primary/40",
  STALE: "bg-orange-500/15 text-orange-300 border-orange-500/40",
  EXCLUDED: "bg-card text-muted-foreground border-border",
};

export function StateChip({ state }: { state: string }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${STATE_STYLES[state] ?? "bg-card text-muted-foreground border-border"}`}
    >
      {state}
    </span>
  );
}

// Display-only: grade semantics live in lib/grade.ts. Unknown/future grade
// values (e.g. a renamed not-quoted grade) render with the neutral style
// instead of crashing or disappearing.
const GRADE_STYLES: Record<string, string> = {
  A: "bg-primary/20 text-primary border-primary/40",
  B: "bg-card text-muted-foreground border-border/40",
  C: "bg-primary/20 text-primary border-primary/40",
  X: "bg-muted text-muted-foreground border-slate-600",
  "—": "bg-card text-muted-foreground border-dashed border-border",
};

export function GradeChip({ grade }: { grade: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center min-w-6 h-6 px-1 rounded text-xs font-mono font-semibold border ${GRADE_STYLES[grade] ?? "bg-muted text-muted-foreground border-slate-600"}`}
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
      ? "text-muted-foreground"
      : "text-foreground";
  const dir = showDirection ? (bps < 0 ? " below" : bps > 0 ? " above" : "") : "";

  return (
    <span className={`font-mono tabular-nums ${color}`}>
      {sign}
      {bps.toFixed(1)} bps{" "}
      <span className="text-muted-foreground text-xs">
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
