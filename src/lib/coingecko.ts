import { z } from "zod";
import { CONFIG } from "./config";
import { fetchWithRetry } from "./http";
import { cgLimiter } from "./limiter";

const TokenMultiItemSchema = z.object({
  id: z.string(),
  attributes: z.object({
    address: z.string(),
    symbol: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    decimals: z.number().nullable().optional(),
    price_usd: z.string().nullable().optional(),
    total_reserve_in_usd: z.string().nullable().optional(),
    volume_usd: z
      .object({
        h24: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  }),
  relationships: z
    .object({
      top_pools: z
        .object({
          data: z.array(z.object({ id: z.string(), type: z.string() })).optional(),
        })
        .optional(),
    })
    .optional(),
});

const PoolIncludedSchema = z.object({
  id: z.string(),
  type: z.string(),
  attributes: z
    .object({
      address: z.string().optional(),
      name: z.string().optional(),
      reserve_in_usd: z.string().nullable().optional(),
      pool_created_at: z.string().nullable().optional(),
    })
    .optional(),
});

export const TokensMultiResponseSchema = z.object({
  data: z.array(TokenMultiItemSchema),
  included: z.array(PoolIncludedSchema).optional(),
});

export interface ParsedOnchainToken {
  mint: string;
  symbol: string | null;
  decimals: number | null;
  pMid: number | null;
  reserveUsd: number | null;
  vol24Usd: number | null;
  topPoolReserveUsd: number | null;
  topPoolConcentrated: boolean;
  /** When this batch was fetched (epoch sec); null for parsed fixtures. */
  fetchedAtSec: number | null;
}

function toNum(v: string | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function parseTokensMultiResponse(raw: unknown): ParsedOnchainToken[] {
  const parsed = TokensMultiResponseSchema.parse(raw);
  const poolsById = new Map(
    (parsed.included ?? [])
      .filter((i) => i.type === "pool")
      .map((i) => [i.id, i])
  );

  return parsed.data.map((item) => {
    const attr = item.attributes;
    const totalRes = toNum(attr.total_reserve_in_usd);
    const topPoolId = item.relationships?.top_pools?.data?.[0]?.id;
    const topPool = topPoolId ? poolsById.get(topPoolId) : undefined;
    const topRes = toNum(topPool?.attributes?.reserve_in_usd);
    const concentrated =
      totalRes !== null && totalRes > 0 && topRes !== null ? topRes / totalRes > 0.9 : false;

    return {
      mint: attr.address,
      symbol: attr.symbol ?? null,
      decimals: attr.decimals ?? null,
      pMid: toNum(attr.price_usd),
      reserveUsd: totalRes,
      vol24Usd: toNum(attr.volume_usd?.h24),
      topPoolReserveUsd: topRes,
      topPoolConcentrated: concentrated,
      fetchedAtSec: null,
    };
  });
}

async function cgFetchJson(endpoint: string): Promise<unknown> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error("COINGECKO_API_KEY missing");
  await cgLimiter.acquire();
  const res = await fetchWithRetry(`${CONFIG.coingeckoBase}${endpoint}`, {
    headers: { "x-cg-pro-api-key": key, accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`CoinGecko HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchTokensMulti(mints: string[]): Promise<ParsedOnchainToken[]> {
  const out: ParsedOnchainToken[] = [];
  for (let i = 0; i < mints.length; i += 50) {
    const batch = mints.slice(i, i + 50);
    const json = await cgFetchJson(
      `/onchain/networks/solana/tokens/multi/${batch.join(",")}?include=top_pools`
    );
    const fetchedAtSec = Math.floor(Date.now() / 1000);
    out.push(
      ...parseTokensMultiResponse(json).map((t) => ({ ...t, fetchedAtSec }))
    );
  }
  return out;
}

export async function fetchRwaList(): Promise<Array<{ id: string; symbol: string; name: string; asset_type: string }>> {
  const json = await cgFetchJson("/rwas/list");
  return z
    .array(z.object({ id: z.string(), symbol: z.string(), name: z.string(), asset_type: z.string() }))
    .parse(json);
}

export async function fetchRwaMarkets(perPage = 100, page = 1): Promise<unknown[]> {
  const json = await cgFetchJson(`/rwas/markets?per_page=${perPage}&page=${page}`);
  return z.array(z.unknown()).parse(json);
}

export async function fetchRwaDetail(id: string): Promise<unknown> {
  return cgFetchJson(`/rwas/${id}?tokens=true&tokenized_market_data=true&perps_market_data=true`);
}
