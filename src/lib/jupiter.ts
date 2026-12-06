import { z } from "zod";
import { rawToUiNumber } from "./basis";
import { CONFIG } from "./config";
import { fetchWithRetry } from "./http";
import { jupiterLimiter } from "./limiter";

export const JupiterQuoteSchema = z.object({
  inputMint: z.string(),
  inAmount: z.string(),
  outputMint: z.string(),
  outAmount: z.string(),
  priceImpactPct: z.string().nullable().optional(),
  routePlan: z
    .array(
      z.object({
        swapInfo: z
          .object({
            label: z.string().optional(),
          })
          .optional(),
      })
    )
    .optional(),
});

export interface ParsedJupiterQuote {
  routeOk: boolean;
  inAmountRaw: string;
  outAmountRaw: string;
  outUiAmount: number;
  priceImpactPct: number | null;
  routeDexes: string[];
}

export function parseJupiterQuoteResponse(raw: unknown, outputDecimals: number): ParsedJupiterQuote {
  const parsed = JupiterQuoteSchema.parse(raw);
  const outUiAmount = rawToUiNumber(parsed.outAmount, outputDecimals);
  const impactNum =
    parsed.priceImpactPct !== null && parsed.priceImpactPct !== undefined
      ? Number(parsed.priceImpactPct)
      : null;
  const dexes = Array.from(
    new Set((parsed.routePlan ?? []).map((r) => r.swapInfo?.label).filter((x): x is string => Boolean(x)))
  );
  return {
    routeOk: outUiAmount > 0,
    inAmountRaw: parsed.inAmount,
    outAmountRaw: parsed.outAmount,
    outUiAmount,
    priceImpactPct: impactNum !== null && Number.isFinite(impactNum) ? impactNum : null,
    routeDexes: dexes,
  };
}

export async function fetchJupiterQuote(
  inputMint: string,
  outputMint: string,
  amountRaw: bigint,
  outputDecimals: number,
  slippageBps = CONFIG.slippageBps
): Promise<ParsedJupiterQuote | { routeOk: false; note: string }> {
  if (amountRaw <= 0n) {
    return { routeOk: false, note: "Amount too small" };
  }
  const key = process.env.JUPITER_API_KEY;
  await jupiterLimiter.acquire();
  const url = `${CONFIG.jupiterBase}/quote?inputMint=${encodeURIComponent(inputMint)}&outputMint=${encodeURIComponent(outputMint)}&amount=${amountRaw.toString()}&slippageBps=${slippageBps}`;
  const headers: Record<string, string> = { accept: "application/json" };
  if (key) headers["x-api-key"] = key;

  try {
    const res = await fetchWithRetry(url, { headers });
    if (!res.ok) {
      return { routeOk: false, note: "not executable via the aggregator right now" };
    }
    const json = await res.json();
    return parseJupiterQuoteResponse(json, outputDecimals);
  } catch {
    return { routeOk: false, note: "not executable via the aggregator right now" };
  }
}
