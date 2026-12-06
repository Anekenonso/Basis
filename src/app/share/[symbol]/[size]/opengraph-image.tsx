import { ImageResponse } from "next/og";
import { loadSnapshot } from "@/lib/snapshot";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({
  params,
}: {
  params: Promise<{ symbol: string; size: string }>;
}) {
  const { symbol, size: sizeParam } = await params;
  const decoded = decodeURIComponent(symbol);
  const { snapshot } = await loadSnapshot();
  const tok = Object.values(snapshot.tokens).find(
    (t) => t.symbol.toLowerCase() === decoded.toLowerCase()
  );

  const buyBps = tok?.exec?.buyCostBps !== null && tok?.exec?.buyCostBps !== undefined
    ? `${tok.exec.buyCostBps > 0 ? "+" : ""}${tok.exec.buyCostBps.toFixed(1)} bps`
    : "N/A";
  const rtBps = tok?.exec?.roundTripBps !== null && tok?.exec?.roundTripBps !== undefined
    ? `${tok.exec.roundTripBps.toFixed(1)} bps`
    : "N/A";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b0f14",
          color: "#e6edf3",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#34d399" }}>BASIS · SOLANA RWA RADAR</div>
          <div style={{ fontSize: 24, color: "#fbbf24" }}>
            {tok?.state ?? "INDICATIVE"} · GRADE {tok?.grade ?? "X"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: 64, fontWeight: 700 }}>
            {tok?.symbol ?? decoded} @ ${Number(sizeParam || 10000).toLocaleString("en-US")}
          </div>
          <div style={{ fontSize: 28, color: "#94a3b8" }}>
            {tok?.issuerName ?? "Solana Tokenized Equity"} · Underlying {tok?.ticker ?? decoded}
          </div>
          <div style={{ display: "flex", gap: "48px", marginTop: "16px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 22, color: "#94a3b8" }}>Buy Cost</span>
              <span style={{ fontSize: 44, fontWeight: 700 }}>{buyBps}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 22, color: "#94a3b8" }}>Round-Trip Cost</span>
              <span style={{ fontSize: 44, fontWeight: 700 }}>{rtBps}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#64748b" }}>
          <span>Data by CoinGecko API · Finnhub · Jupiter</span>
          <span>{new Date(snapshot.updated * 1000).toISOString().slice(0, 16)} UTC</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
