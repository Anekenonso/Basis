import { z } from "zod";
import { CONFIG } from "./config";
import { fetchWithRetry } from "./http";
import { finnhubLimiter } from "./limiter";
import type { MarketSession } from "./types";

export const FinnhubMarketStatusSchema = z.object({
  exchange: z.string(),
  holiday: z.string().nullable().optional(),
  isOpen: z.boolean(),
  session: z.string().nullable().optional(),
  t: z.number(),
  timezone: z.string().optional(),
});

export const FinnhubQuoteSchema = z.object({
  c: z.number().nullable().optional(),
  pc: z.number().nullable().optional(),
  t: z.number().nullable().optional(),
});

export function parseMarketStatus(raw: unknown): {
  isOpen: boolean;
  isHoliday: boolean;
  session: MarketSession;
  t: number;
} {
  const parsed = FinnhubMarketStatusSchema.parse(raw);
  const isHoliday = Boolean(parsed.holiday);
  let session: MarketSession = "closed";
  if (isHoliday) session = "holiday";
  else if (parsed.isOpen || parsed.session === "regular") session = "regular";
  else if (parsed.session === "pre-market") session = "pre";
  else if (parsed.session === "post-market") session = "post";
  return {
    isOpen: parsed.isOpen,
    isHoliday,
    session,
    t: parsed.t,
  };
}

export function parseFinnhubQuote(
  raw: unknown,
  nowSec = Math.floor(Date.now() / 1000)
): { price: number | null; quoteT: number | null; quoteAgeSec: number | null } {
  const parsed = FinnhubQuoteSchema.parse(raw);
  const price = parsed.c && parsed.c > 0 ? parsed.c : null;
  const quoteT = parsed.t && parsed.t > 0 ? parsed.t : null;
  const quoteAgeSec = quoteT !== null ? Math.max(0, nowSec - quoteT) : null;
  return { price, quoteT, quoteAgeSec };
}

async function fhFetchJson(endpoint: string): Promise<unknown> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) throw new Error("FINNHUB_API_KEY missing");
  await finnhubLimiter.acquire();
  const sep = endpoint.includes("?") ? "&" : "?";
  const res = await fetchWithRetry(`${CONFIG.finnhubBase}${endpoint}${sep}token=${encodeURIComponent(key)}`);
  if (!res.ok) {
    throw new Error(`Finnhub HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchFinnhubMarketStatus() {
  const json = await fhFetchJson("/stock/market-status?exchange=US");
  return parseMarketStatus(json);
}

export async function fetchFinnhubQuote(ticker: string) {
  const json = await fhFetchJson(`/quote?symbol=${encodeURIComponent(ticker.toUpperCase())}`);
  return parseFinnhubQuote(json);
}
