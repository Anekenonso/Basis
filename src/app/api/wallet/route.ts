import { NextResponse } from "next/server";
import { z } from "zod";
import { CONFIG } from "@/lib/config";
import type { WalletProgressEvent } from "@/lib/types";
import { scanWalletExit } from "@/lib/wallet";

const WalletBodySchema = z.object({
  // Optional only when demo:true — the server substitutes the configured
  // demo wallet so the client never needs to know or send it.
  address: z.string().min(32).max(64).optional(),
  sellPct: z.number().min(1).max(100).default(100),
  /** Run the capped demo simulation instead of a full-size scan. */
  demo: z.boolean().default(false),
  /** Stream NDJSON progress events (reading -> quoting -> rows -> done). */
  stream: z.boolean().default(false),
});

function errorResponse(msg: string) {
  if (msg === "INVALID_ADDRESS") {
    return NextResponse.json({ error: "Address not valid", code: "INVALID_ADDRESS" }, { status: 400 });
  }
  return NextResponse.json({ error: "RPC unavailable, try again", code: "RPC_UNAVAILABLE" }, { status: 503 });
}

export async function POST(req: Request) {
  let parsed: z.infer<typeof WalletBodySchema>;
  try {
    const body = await req.json();
    const result = WalletBodySchema.safeParse(body);
    if (!result.success || (!result.data.demo && !result.data.address)) {
      return NextResponse.json({ error: "Address not valid", code: "INVALID_ADDRESS" }, { status: 400 });
    }
    parsed = result.data;
  } catch {
    return NextResponse.json({ error: "Address not valid", code: "INVALID_ADDRESS" }, { status: 400 });
  }

  const address = parsed.demo ? CONFIG.demoWallet : parsed.address!;
  const options = { demoSimulation: parsed.demo, signal: req.signal };

  if (!parsed.stream) {
    try {
      const result = await scanWalletExit(address, parsed.sellPct, options);
      return NextResponse.json(result);
    } catch (err) {
      return errorResponse(err instanceof Error ? err.message : "");
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: WalletProgressEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // Client disconnected; the abort signal stops further quoting.
        }
      };
      try {
        const result = await scanWalletExit(address, parsed.sellPct, {
          ...options,
          onProgress: send,
        });
        send({ type: "done", result });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg !== "ABORTED") {
          send(
            msg === "INVALID_ADDRESS"
              ? { type: "error", error: "Address not valid", code: "INVALID_ADDRESS" }
              : { type: "error", error: "RPC unavailable, try again", code: "RPC_UNAVAILABLE" }
          );
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed by a disconnect.
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
