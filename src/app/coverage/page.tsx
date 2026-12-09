import { loadSnapshot } from "@/lib/snapshot";

export const revalidate = 60;
export const dynamic = "force-static";

export default async function CoveragePage() {
  const { snapshot } = await loadSnapshot();
  const includedCount = Object.values(snapshot.tokens).filter((t) => t.state !== "EXCLUDED").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Coverage &amp; Exclusions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {includedCount} tokens in active coverage · {snapshot.excluded.length} excluded or quarantined for unit/reference safety.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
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
      </div>
    </div>
  );
}
