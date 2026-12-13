export const instant = false;
import Link from "next/link";
import { formatUsdCompact, GradeChip, StateChip } from "@/components/Chips";
import { FreshnessLine, StaleSnapshotBanner } from "@/components/Freshness";
import { loadSnapshot } from "@/lib/snapshot";

export default async function CoveragePage() {
  const { snapshot } = await loadSnapshot();

  const covered = Object.values(snapshot.tokens)
    .filter((t) => t.state !== "EXCLUDED")
    .sort((a, b) => {
      const aq = a.exec?.routeOk ? 0 : 1;
      const bq = b.exec?.routeOk ? 0 : 1;
      if (aq !== bq) return aq - bq;
      return (b.reserveUsd ?? 0) - (a.reserveUsd ?? 0);
    });
  const quotedCount = covered.filter((t) => t.exec?.routeOk).length;
  const issuers = new Map<string, number>();
  for (const t of covered) issuers.set(t.issuerName, (issuers.get(t.issuerName) ?? 0) + 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Coverage &amp; Exclusions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {covered.length} tokens in active coverage · {quotedCount} quoted at the $
          {snapshot.refSize.toLocaleString("en-US")} reference size · {snapshot.excluded.length}{" "}
          excluded or quarantined for unit/reference safety.
        </p>
        <p className="text-xs text-muted-foreground mt-1 font-mono">
          <FreshnessLine
            updated={snapshot.updated}
            marketOpen={snapshot.market.open}
            lastCloseDate={snapshot.market.lastCloseDate}
          />
        </p>
        <p className="text-xs text-muted-foreground mt-2 max-w-3xl">
          Covered does not mean quoted: a token can be tracked and unit-verified yet have no
          executable $10K route in the latest snapshot. Not-quoted tokens stay listed here and on
          the radar (behind “Show all”) instead of being silently dropped. Issuers covered:{" "}
          {[...issuers.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([name, n]) => `${name} (${n})`)
            .join(" · ")}
          .
        </p>
      </div>

      <StaleSnapshotBanner
        updated={snapshot.updated}
        marketOpen={snapshot.market.open}
        lastCloseDate={snapshot.market.lastCloseDate}
      />

      {/* Covered tokens */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Covered tokens</h2>
          <span className="text-xs font-mono text-muted-foreground">{covered.length} tokens</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-background text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Token</th>
                <th className="px-3 py-3 font-medium">Underlying</th>
                <th className="px-3 py-3 font-medium">Issuer</th>
                <th className="px-3 py-3 font-medium">State</th>
                <th className="px-3 py-3 font-medium">Grade</th>
                <th className="px-3 py-3 font-medium">Quoted at $10K</th>
                <th className="px-3 py-3 font-medium">Reserve</th>
                <th className="px-4 py-3 font-medium text-right">Ticket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {covered.map((t) => (
                <tr key={t.mint} className="hover:bg-muted/40">
                  <td className="px-4 py-3 font-semibold text-foreground">{t.symbol}</td>
                  <td className="px-3 py-3 font-mono text-muted-foreground">{t.ticker}</td>
                  <td className="px-3 py-3 text-muted-foreground">{t.issuerName}</td>
                  <td className="px-3 py-3">
                    <StateChip state={t.state} />
                  </td>
                  <td className="px-3 py-3">
                    <GradeChip grade={t.grade} />
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {t.exec?.routeOk ? "Yes" : "Not quoted"}
                  </td>
                  <td className="px-3 py-3 font-mono text-muted-foreground">
                    {formatUsdCompact(t.reserveUsd)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/ticket/${t.mint}`}
                      className="inline-flex items-center px-3 py-1 rounded bg-card hover:bg-muted text-foreground border border-border text-xs font-medium"
                    >
                      Ticket &amp; Ladder
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Excluded / quarantined */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Excluded &amp; quarantined</h2>
          <span className="text-xs font-mono text-muted-foreground">
            {snapshot.excluded.length} tokens
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-background text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Token</th>
                <th className="px-3 py-3 font-medium">Underlying</th>
                <th className="px-3 py-3 font-medium">Issuer</th>
                <th className="px-3 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {snapshot.excluded.map((ex) => (
                <tr key={ex.mint} className="hover:bg-card">
                  <td className="px-4 py-3 font-semibold text-foreground">{ex.symbol}</td>
                  <td className="px-3 py-3 font-mono text-muted-foreground">{ex.ticker}</td>
                  <td className="px-3 py-3 text-muted-foreground">{ex.issuerId}</td>
                  <td className="px-3 py-3 text-muted-foreground">{ex.reason}</td>
                  <td className="px-4 py-3">
                    {ex.sourceUrl ? (
                      <a
                        href={ex.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-muted-foreground hover:underline"
                      >
                        Issuer Docs
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
