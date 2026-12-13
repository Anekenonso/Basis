import { notFound } from "next/navigation";
import { TicketClient } from "@/components/TicketClient";
import { loadSnapshot, loadTape, loadUniverseTokens } from "@/lib/snapshot";
import { buildSnapshotTicket } from "@/lib/ticket-snapshot";

export const instant = false;

/**
 * Renders instantly from the collector snapshot; TicketClient then fetches
 * live quotes from /api/ticket/[mint] and swaps them in. The page must never
 * block on Jupiter/CoinGecko/Finnhub round-trips.
 */
export default async function TicketPage({ params }: { params: Promise<{ mint: string }> }) {
  const { mint } = await params;
  const token = loadUniverseTokens().find((t) => t.mint === mint);
  if (!token) notFound();

  const [{ snapshot }, tape] = await Promise.all([loadSnapshot(), loadTape()]);
  const initial = buildSnapshotTicket(token, snapshot, tape);
  return <TicketClient initial={initial} />;
}
