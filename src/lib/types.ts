export type UnitStatus = "VERIFIED" | "ADJUSTED" | "UNVERIFIED";
export type State = "LIVE" | "INDICATIVE" | "STALE" | "EXCLUDED";
/**
 * "—" is the neutral not-quoted grade: the collector only quotes the top
 * tokens by reserve, so executability is unknown. It is distinct from "X",
 * which means quoted-and-not-executable, excluded, or stale.
 */
export type Grade = "A" | "B" | "C" | "X" | "—";
export type MarketSession = "regular" | "pre" | "post" | "closed" | "holiday";

export interface UniverseToken {
  rwaId: string;
  ticker: string;
  assetType: "stock" | "etf";
  coinId: string;
  symbol: string;
  name: string;
  mint: string;
  decimals: number | null;
  issuerId: string;
  issuerName: string;
  unitStatus: UnitStatus;
  unitNote: string;
  /** scaledUiAmountConfig multiplier; null when not audited/unknown. */
  unitMultiplier: number | null;
  /**
   * Per-mint audited issuer-control flag (transfer hook / pausable /
   * permanent delegate). Undefined = not audited per mint; never assume.
   */
  issuerControlledFeatures?: boolean;
  sourceUrl?: string;
}

export interface ExecSummary {
  n: number;
  buyCostBps: number | null;
  sellProceedsBps: number | null;
  roundTripBps: number | null;
  routeOk: boolean;
  quoteT: number;
  priceImpactPct?: number | null;
  routeDexes?: string[];
}

export interface TokenSnapshot {
  mint: string;
  ticker: string;
  symbol: string;
  name: string;
  issuerId: string;
  issuerName: string;
  unitStatus: UnitStatus;
  unitNote: string;
  /** Multiplier the stored basis/exec figures were adjusted with. */
  unitMultiplier?: number | null;
  t: number;
  state: State;
  reason: string | null;
  pMid: number | null;
  reserveUsd: number | null;
  vol24Usd: number | null;
  topPoolConcentrated?: boolean;
  rawBasisBps: number | null;
  exec: ExecSummary | null;
  grade: Grade;
  gradeReasons?: string[];
  flags: string[];
}

export interface ExcludedToken {
  mint: string;
  symbol: string;
  ticker: string;
  issuerId: string;
  reason: string;
  sourceUrl?: string;
}

export interface Snapshot {
  v: 1;
  updated: number;
  market: {
    open: boolean;
    session: MarketSession;
    lastCloseDate: string | null;
  };
  refSize: number;
  tokens: Record<string, TokenSnapshot>;
  excluded: ExcludedToken[];
  lastLive: {
    at: number;
    tokens: Record<string, TokenSnapshot>;
  } | null;
}

export interface TapeRow {
  t: number;
  mint: string;
  raw: number;
  buy: number | null;
  sell: number | null;
}

export interface Tape {
  v: 1;
  rows: TapeRow[];
}

export interface LadderPoint {
  n: number;
  routeOk: boolean;
  buyCostBps: number | null;
  sellProceedsBps: number | null;
  roundTripBps: number | null;
  priceImpactPct: number | null;
  routeDexes: string[];
  quoteAgeSec: number | null;
  note?: string;
}

export interface BestVenueInfo {
  mint: string;
  symbol: string;
  issuerId: string;
  issuerName: string;
  buyCostBps: number | null;
  marginBps: number | null;
  grade: Grade;
}

export interface TicketResponse {
  token: UniverseToken;
  state: State;
  stateReason: string | null;
  market: Snapshot["market"];
  rawBasisBps: number | null;
  reserveUsd: number | null;
  vol24Usd: number | null;
  ladder: LadderPoint[];
  usableDepth: { label: string; maxNotional: number | null };
  toleranceBps: number;
  grade: Grade;
  reasons: string[];
  flags: string[];
  bestVenue: BestVenueInfo | null;
  zScore: { z: number | null; n: number; label: string };
  asOf: number;
  notes: string[];
  /** "live" = ladder just re-quoted; "snapshot" = collector figures, live refresh pending/unavailable. */
  source?: "live" | "snapshot";
  /** Epoch seconds of the collector snapshot these figures came from / were compared against. */
  snapshotUpdated?: number;
}

export interface WalletExitRow {
  mint: string;
  symbol: string;
  ticker: string;
  issuerId: string;
  issuerName: string;
  qty: number;
  rawAmount: string;
  decimals: number;
  valueMidUsd: number | null;
  exitUsd: number | null;
  exitGapBps: number | null;
  exitImpactBps: number | null;
  state: State;
  grade: Grade;
  flags: string[];
  routeOk: boolean;
  note?: string;
}

export interface WalletSimulationInfo {
  /** True when positions were capped for the demo instead of scanned at full size. */
  capped: true;
  capUsdPerPosition: number;
  maxPositions: number;
  /** How the simulated positions were chosen, in plain language for the UI. */
  selection: string;
  note: string;
}

export interface WalletExitResponse {
  address: string;
  scannedAt: number;
  /** Sell percentage this result was quoted at (25 / 50 / 100). */
  sellPct: number;
  market: Snapshot["market"];
  rows: WalletExitRow[];
  counts: {
    held: number;
    inScope: number;
    dust: number;
    capped: boolean;
  };
  /** Present only for the capped demo simulation; absent for a real wallet scan. */
  simulation?: WalletSimulationInfo;
  notes: string[];
}

/** NDJSON events streamed by POST /api/wallet when `stream: true`. */
export type WalletProgressEvent =
  | { type: "phase"; phase: "reading" }
  | {
      type: "phase";
      phase: "quoting";
      total: number;
      address: string;
      sellPct: number;
      market: Snapshot["market"];
      counts: WalletExitResponse["counts"];
      simulation?: WalletSimulationInfo;
    }
  | { type: "row"; row: WalletExitRow; index: number; total: number }
  | { type: "done"; result: WalletExitResponse }
  | { type: "error"; error: string; code: string };
