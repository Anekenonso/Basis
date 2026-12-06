import { PublicKey } from "@solana/web3.js";
import { SPL_TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID, USDC_DECIMALS, USDC_MINT } from "./config";
import { fetchWithRetry } from "./http";
import { fetchJupiterQuote } from "./jupiter";
import { loadSnapshot, loadUniverseTokens } from "./snapshot";
import type { WalletExitResponse, WalletExitRow } from "./types";

export interface ParsedTokenHolding {
  mint: string;
  rawAmount: string;
  decimals: number;
  uiAmount: number;
  program: "spl-token" | "spl-token-2022";
}

export function isValidSolanaAddress(address: string): boolean {
  try {
    const pk = new PublicKey(address.trim());
    return PublicKey.isOnCurve(pk.toBytes()) || pk.toBase58() === address.trim();
  } catch {
    return false;
  }
}

export function parseTokenAccountsResult(
  raw: unknown,
  program: "spl-token" | "spl-token-2022"
): ParsedTokenHolding[] {
  const value = (raw as { value?: Array<Record<string, unknown>> })?.value ?? [];
  const holdings: ParsedTokenHolding[] = [];

  for (const item of value) {
    const account = item?.account as { data?: { parsed?: { info?: { mint?: string; tokenAmount?: Record<string, unknown> } } } } | undefined;
    const info = account?.data?.parsed?.info;
    const ta = info?.tokenAmount;
    if (!info?.mint || !ta) continue;
    const rawAmount = String(ta.amount ?? "0");
    if (rawAmount === "0") continue;
    const uiAmount = Number(ta.uiAmountString ?? ta.uiAmount ?? 0);
    if (!Number.isFinite(uiAmount) || uiAmount <= 0) continue;

    holdings.push({
      mint: String(info.mint),
      rawAmount,
      decimals: Number(ta.decimals ?? 0),
      uiAmount,
      program,
    });
  }
  return holdings;
}

async function rpcCall(method: string, params: unknown[]) {
  const rpcUrl = process.env.SOLANA_RPC_URL;
  if (!rpcUrl) throw new Error("SOLANA_RPC_URL missing");
  const res = await fetchWithRetry(
    rpcUrl,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    },
    10000,
    2
  );
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const json = (await res.json()) as { result?: unknown; error?: unknown };
  if (json.error) throw new Error("RPC error");
  return json.result;
}

export async function scanWalletExit(
  address: string,
  sellPct = 100
): Promise<WalletExitResponse> {
  const cleanAddr = address.trim();
  if (!isValidSolanaAddress(cleanAddr)) {
    throw new Error("INVALID_ADDRESS");
  }

  const [splRaw, t2022Raw] = await Promise.all([
    rpcCall("getTokenAccountsByOwner", [
      cleanAddr,
      { programId: SPL_TOKEN_PROGRAM_ID },
      { encoding: "jsonParsed" },
    ]),
    rpcCall("getTokenAccountsByOwner", [
      cleanAddr,
      { programId: TOKEN_2022_PROGRAM_ID },
      { encoding: "jsonParsed" },
    ]),
  ]);

  const allHoldings = [
    ...parseTokenAccountsResult(splRaw, "spl-token"),
    ...parseTokenAccountsResult(t2022Raw, "spl-token-2022"),
  ];

  const universe = loadUniverseTokens();
  const byMint = new Map(universe.map((t) => [t.mint, t]));
  const { snapshot } = await loadSnapshot();

  // Merge multiple token accounts for same mint
  const merged = new Map<string, { rawAmount: bigint; decimals: number; uiAmount: number }>();
  for (const h of allHoldings) {
    if (!byMint.has(h.mint)) continue;
    const prev = merged.get(h.mint);
    if (prev) {
      merged.set(h.mint, {
        rawAmount: prev.rawAmount + BigInt(h.rawAmount),
        decimals: h.decimals,
        uiAmount: prev.uiAmount + h.uiAmount,
      });
    } else {
      merged.set(h.mint, {
        rawAmount: BigInt(h.rawAmount),
        decimals: h.decimals,
        uiAmount: h.uiAmount,
      });
    }
  }

  let dustCount = 0;
  const candidates: Array<{ mint: string; rawAmount: bigint; decimals: number; uiAmount: number; valueMidUsd: number | null }> = [];
  for (const [mint, val] of merged.entries()) {
    const snap = snapshot.tokens[mint];
    const pMid = snap?.pMid ?? null;
    const valueMidUsd = pMid !== null ? val.uiAmount * pMid : null;
    if (valueMidUsd !== null && valueMidUsd < 5) {
      dustCount++;
      continue;
    }
    candidates.push({ mint, ...val, valueMidUsd });
  }

  const capped = candidates.length > 20;
  const topCandidates = candidates
    .sort((a, b) => (b.valueMidUsd ?? 0) - (a.valueMidUsd ?? 0))
    .slice(0, 20);

  const pct = Math.min(100, Math.max(1, sellPct));
  const rows: WalletExitRow[] = [];
  const notes: string[] = [];

  for (const item of topCandidates) {
    const tok = byMint.get(item.mint)!;
    const snap = snapshot.tokens[item.mint];
    const pMid = snap?.pMid ?? null;
    const rawToSell = (item.rawAmount * BigInt(pct)) / 100n;
    const qtyToSell = (item.uiAmount * pct) / 100;
    const valueMidUsd = pMid !== null ? qtyToSell * pMid : null;

    const quote = await fetchJupiterQuote(item.mint, USDC_MINT, rawToSell, USDC_DECIMALS);
    let exitUsd: number | null = null;
    let exitImpactBps: number | null = null;
    let exitGapBps: number | null = null;
    let routeOk = false;
    let note: string | undefined;

    if (quote.routeOk) {
      routeOk = true;
      exitUsd = quote.outUiAmount;
      const pExit = qtyToSell > 0 ? exitUsd / qtyToSell : null;
      if (pExit !== null && pMid !== null && pMid > 0) {
        exitImpactBps = Math.round((1 - pExit / pMid) * 1000000) / 100;
        if (snap?.rawBasisBps !== null && snap?.rawBasisBps !== undefined) {
          // Derive implied p_ref from p_mid and rawBasisBps without storing p_ref
          const pRefImplied = pMid / (1 + snap.rawBasisBps / 10000);
          exitGapBps = Math.round(((pExit / pRefImplied) - 1) * 1000000) / 100;
        }
      }
    } else {
      note = "not executable right now";
    }

    rows.push({
      mint: item.mint,
      symbol: tok.symbol,
      ticker: tok.ticker,
      issuerId: tok.issuerId,
      issuerName: tok.issuerName,
      qty: qtyToSell,
      rawAmount: rawToSell.toString(),
      decimals: item.decimals,
      valueMidUsd,
      exitUsd,
      exitGapBps,
      exitImpactBps,
      state: snap?.state ?? "EXCLUDED",
      grade: routeOk ? snap?.grade ?? "C" : "X",
      flags: snap?.flags ?? [],
      routeOk,
      note,
    });
  }

  return {
    address: cleanAddr,
    scannedAt: Math.floor(Date.now() / 1000),
    market: snapshot.market,
    rows,
    counts: {
      held: allHoldings.length,
      inScope: merged.size,
      dust: dustCount,
      capped,
    },
    notes,
  };
}
