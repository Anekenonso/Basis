import { PublicKey } from "@solana/web3.js";
import { SPL_TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID, USDC_DECIMALS, USDC_MINT } from "./config";
import { fetchWithRetry } from "./http";
import { snapshotBasisBps } from "./basis";
import { fetchJupiterQuote } from "./jupiter";
import { loadSnapshot, loadUniverseTokens } from "./snapshot";
import type { WalletExitResponse, WalletExitRow, WalletProgressEvent, WalletSimulationInfo } from "./types";
import {
  capFraction,
  DEMO_CAP_USD_PER_POSITION,
  DEMO_MAX_POSITIONS,
  scaleRawAmount,
} from "./wallet-summary";

export {
  capFraction,
  DEMO_CAP_USD_PER_POSITION,
  DEMO_MAX_POSITIONS,
  scaleRawAmount,
  summarizeWalletRows,
  type WalletSummary,
} from "./wallet-summary";

export interface ParsedTokenHolding {
  mint: string;
  rawAmount: string;
  decimals: number;
  uiAmount: number;
  program: "spl-token" | "spl-token-2022";
}

export interface ScanWalletOptions {
  /** Cap positions at DEMO_CAP_USD_PER_POSITION and quote at most DEMO_MAX_POSITIONS verified holdings. */
  demoSimulation?: boolean;
  onProgress?: (event: WalletProgressEvent) => void;
  signal?: AbortSignal;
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
  sellPct = 100,
  options: ScanWalletOptions = {}
): Promise<WalletExitResponse> {
  const cleanAddr = address.trim();
  if (!isValidSolanaAddress(cleanAddr)) {
    throw new Error("INVALID_ADDRESS");
  }
  const demoSimulation = options.demoSimulation === true;
  options.onProgress?.({ type: "phase", phase: "reading" });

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
    // uiAmount is scaled by the Token-2022 multiplier; pMid is per unscaled unit.
    const mult = byMint.get(mint)?.unitMultiplier;
    const unscaledQty = val.uiAmount / (mult && mult > 0 ? mult : 1);
    const valueMidUsd = pMid !== null ? unscaledQty * pMid : null;
    if (valueMidUsd !== null && valueMidUsd < 5) {
      dustCount++;
      continue;
    }
    candidates.push({ mint, ...val, valueMidUsd });
  }

  const pct = Math.min(100, Math.max(1, sellPct));

  // Real scan: top 20 by mid value, quoted at full size.
  // Demo simulation: verified, non-excluded positions with a mid price,
  // largest reserve first (most likely to have an executable route), at most
  // DEMO_MAX_POSITIONS, each capped at DEMO_CAP_USD_PER_POSITION mid value
  // before the sell percentage is applied.
  const demoCandidates = demoSimulation
    ? candidates
        .filter((c) => {
          const tok = byMint.get(c.mint);
          const snap = snapshot.tokens[c.mint];
          return (
            tok?.unitStatus === "VERIFIED" &&
            snap !== undefined &&
            snap.state !== "EXCLUDED" &&
            c.valueMidUsd !== null &&
            c.valueMidUsd > 0
          );
        })
        .sort(
          (a, b) =>
            (snapshot.tokens[b.mint]?.reserveUsd ?? 0) -
            (snapshot.tokens[a.mint]?.reserveUsd ?? 0)
        )
        .slice(0, DEMO_MAX_POSITIONS)
    : null;
  const topCandidates =
    demoCandidates ??
    candidates.sort((a, b) => (b.valueMidUsd ?? 0) - (a.valueMidUsd ?? 0)).slice(0, 20);
  const capped = demoSimulation || candidates.length > 20;

  const simulation: WalletSimulationInfo | undefined = demoSimulation
    ? {
        capped: true,
        capUsdPerPosition: DEMO_CAP_USD_PER_POSITION,
        maxPositions: DEMO_MAX_POSITIONS,
        selection:
          "Up to 8 verified positions actually held by the public demo wallet, largest pool reserve first, each capped at $2,500 mid value before the sell % is applied.",
        note: "Simulation at retail size — not this wallet's actual exit. Its real positions are far larger; paste the address manually to scan them uncapped.",
      }
    : undefined;

  const counts = {
    held: allHoldings.length,
    inScope: merged.size,
    dust: dustCount,
    capped,
  };
  options.onProgress?.({
    type: "phase",
    phase: "quoting",
    total: topCandidates.length,
    address: cleanAddr,
    sellPct: pct,
    market: snapshot.market,
    counts,
    simulation,
  });

  const rows: WalletExitRow[] = [];
  const notes: string[] = simulation ? [simulation.note] : [];

  for (const [index, item] of topCandidates.entries()) {
    if (options.signal?.aborted) {
      throw new Error("ABORTED");
    }
    const tok = byMint.get(item.mint)!;
    const snap = snapshot.tokens[item.mint];
    const pMid = snap?.pMid ?? null;
    const fraction = demoSimulation
      ? capFraction(item.valueMidUsd, DEMO_CAP_USD_PER_POSITION)
      : 1;
    const rawCapped = scaleRawAmount(item.rawAmount, fraction);
    const rawToSell = (rawCapped * BigInt(pct)) / 100n;
    const qtyToSell = (item.uiAmount * fraction * pct) / 100;
    const mult = tok.unitMultiplier && tok.unitMultiplier > 0 ? tok.unitMultiplier : 1;
    const unscaledQtyToSell = qtyToSell / mult;
    const valueMidUsd = pMid !== null ? unscaledQtyToSell * pMid : null;

    const quote = await fetchJupiterQuote(item.mint, USDC_MINT, rawToSell, USDC_DECIMALS);
    let exitUsd: number | null = null;
    let exitImpactBps: number | null = null;
    let exitGapBps: number | null = null;
    let routeOk = false;
    let note: string | undefined;

    if (quote.routeOk) {
      routeOk = true;
      exitUsd = quote.outUiAmount;
      const pExit = unscaledQtyToSell > 0 ? exitUsd / unscaledQtyToSell : null;
      if (pExit !== null && pMid !== null && pMid > 0) {
        exitImpactBps = Math.round((1 - pExit / pMid) * 1000000) / 100;
        const correctedBps = snapshotBasisBps(snap?.rawBasisBps, snap?.unitMultiplier, tok.unitMultiplier);
        if (correctedBps !== null) {
          const pRefImplied = pMid / (1 + correctedBps / 10000);
          exitGapBps = Math.round(((pExit / pRefImplied) - 1) * 1000000) / 100;
        }
      }
    } else {
      note = "not executable right now";
    }

    const row: WalletExitRow = {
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
      // Quoted in this scan: failed quote is a real X; neutral snapshot
      // grade ("—") becomes C once an exit route is proven.
      grade: routeOk ? (snap?.grade && snap.grade !== "—" ? snap.grade : "C") : "X",
      flags: snap?.flags ?? [],
      routeOk,
      note,
    };
    rows.push(row);
    options.onProgress?.({ type: "row", row, index, total: topCandidates.length });
  }

  return {
    address: cleanAddr,
    scannedAt: Math.floor(Date.now() / 1000),
    sellPct: pct,
    market: snapshot.market,
    rows,
    counts,
    simulation,
    notes,
  };
}
