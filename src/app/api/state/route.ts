import { NextResponse } from "next/server";
import { getNyParts, sessionFor } from "@/lib/market-state";
import { loadSnapshot } from "@/lib/snapshot";

export async function GET() {
  const now = new Date();
  const { snapshot } = await loadSnapshot();
  const computedSession = sessionFor(now, snapshot.market.session === "holiday");
  const ny = getNyParts(now);

  return NextResponse.json({
    nowUtc: now.toISOString(),
    nyDate: ny.dateStr,
    nyTime: `${String(ny.hour).padStart(2, "0")}:${String(ny.minute).padStart(2, "0")} ET`,
    computedSession,
    snapshotMarket: snapshot.market,
    snapshotUpdated: snapshot.updated,
  });
}
