import { loadSnapshot } from "@/lib/snapshot";

export const instant = false;

export default async function CoveragePage() {
  const { snapshot } = await loadSnapshot();
  const includedCount = Object.values(snapshot.tokens).filter((t) => t.state !== "EXCLUDED").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Coverage &amp; Exclusions</h1>
        <p className="text-sm text-slate-400 mt-1">
          {includedCount} tokens in active coverage · {snapshot.excluded.length} excluded or quarantined for unit/reference safety.
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#111822] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-[#0d131b] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-2.5 font-medium">Token</th>
                <th className="px-3 py-2.5 font-medium">Underlying</th>
                <th className="px-3 py-2.5 font-medium">Issuer</th>
                <th className="px-3 py-2.5 font-medium">Reason</th>
                <th className="px-4 py-2.5 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {snapshot.excluded.map((ex) => (
                <tr key={ex.mint} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-semibold text-white">{ex.symbol}</td>
                  <td className="px-3 py-3 font-mono text-slate-300">{ex.ticker}</td>
                  <td className="px-3 py-3 text-slate-400">{ex.issuerId}</td>
                  <td className="px-3 py-3 text-rose-300">{ex.reason}</td>
                  <td className="px-4 py-3">
                    {ex.sourceUrl ? (
                      <a
                        href={ex.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-400 hover:underline"
                      >
                        Issuer Docs
                      </a>
                    ) : (
                      <span className="text-slate-500">—</span>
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
