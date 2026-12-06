export const LADDER_SIZES = [500, 2000, 10000, 25000, 50000] as const;
export const TOLERANCE_OPTIONS = [25, 50, 100, 150] as const;

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDC_DECIMALS = 6;

export const SPL_TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM_ID = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export const DEFAULT_DEMO_WALLET = "9U76mo3WuP28s4kYJ9CMH1CiQh6Ph3r5Zg5awZM5vMQd";

function intEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const CONFIG = {
  refSize: 10000,
  quarantineBps: intEnv("QUARANTINE_BPS", 500),
  stateMaxAgeSec: intEnv("STATE_MAX_AGE_SEC", 120),
  toleranceBps: intEnv("TOLERANCE_BPS", 100),
  quoteMaxAgeSec: 60,
  slippageBps: 50,
  topKCollectorQuotes: 24,
  demoWallet: process.env.DEMO_WALLET?.trim() || DEFAULT_DEMO_WALLET,
  dataSource: (process.env.DATA_SOURCE?.trim() || "local") as "local" | "remote",
  snapshotRemoteUrl: process.env.SNAPSHOT_REMOTE_URL?.trim() || "",
  coingeckoBase: process.env.COINGECKO_API_BASE?.trim() || "https://pro-api.coingecko.com/api/v3",
  jupiterBase: process.env.JUPITER_API_BASE?.trim() || "https://api.jup.ag/swap/v1",
  finnhubBase: "https://finnhub.io/api/v1",
} as const;
