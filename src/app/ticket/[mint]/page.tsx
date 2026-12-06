import { notFound } from "next/navigation";
import { TicketClient } from "@/components/TicketClient";
import { GET as getTicket } from "@/app/api/ticket/[mint]/route";

export const instant = false;

export default async function TicketPage({ params }: { params: Promise<{ mint: string }> }) {
  const { mint } = await params;
  const req = new Request(`http://localhost/api/ticket/${mint}`);
  const res = await getTicket(req, { params: Promise.resolve({ mint }) });
  if (!res.ok) notFound();
  const data = await res.json();
  return <TicketClient initial={data} />;
}
