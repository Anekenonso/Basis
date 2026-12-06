export type UnitStatus = "VERIFIED" | "ADJUSTED" | "UNVERIFIED";
export type State = "LIVE" | "INDICATIVE" | "STALE" | "EXCLUDED";
export type Grade = "A" | "B" | "C" | "X";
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

export interface WalletExitResponse {
  address: string;
  scannedAt: number;
  market: Snapshot["market"];
  rows: WalletExitRow[];
  counts: {
    held: number;
    inScope: number;
    dust: number;
    capped: boolean;
  };
  notes: string[];
}
