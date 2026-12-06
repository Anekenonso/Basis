import { NextResponse } from "next/server";
import { z } from "zod";
import { scanWalletExit } from "@/lib/wallet";

const WalletBodySchema = z.object({
  address: z.string().min(32).max(64),
  sellPct: z.number().min(1).max(100).default(100),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = WalletBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Address not valid", code: "INVALID_ADDRESS" }, { status: 400 });
    }
    const result = await scanWalletExit(parsed.data.address, parsed.data.sellPct);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "INVALID_ADDRESS") {
      return NextResponse.json({ error: "Address not valid", code: "INVALID_ADDRESS" }, { status: 400 });
    }
    return NextResponse.json({ error: "RPC unavailable, try again", code: "RPC_UNAVAILABLE" }, { status: 503 });
  }
}
