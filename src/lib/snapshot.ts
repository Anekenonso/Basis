import fs from "node:fs";
import { cacheLife } from "next/cache";
import path from "node:path";
import { CONFIG } from "./config";
import type { Snapshot, Tape, UnitStatus, UniverseToken } from "./types";

const DATA_DIR = path.resolve(process.cwd(), "data");

export function loadUniverseTokens(): UniverseToken[] {
  const universePath = path.join(DATA_DIR, "universe.json");
  const unitStatusPath = path.join(DATA_DIR, "unit-status.json");
  if (!fs.existsSync(universePath)) return [];

  const universeRaw = JSON.parse(fs.readFileSync(universePath, "utf8"));
  const unitStatusRaw = fs.existsSync(unitStatusPath)
    ? JSON.parse(fs.readFileSync(unitStatusPath, "utf8"))
    : { tokens: {} };

  const statusMap = unitStatusRaw.tokens || {};
  return (universeRaw.tokens || []).map((t: Record<string, unknown>) => {
    const mint = String(t.mint ?? "");
    const st = statusMap[mint];
    return {
      rwaId: String(t.rwaId ?? ""),
      ticker: String(t.rwaSymbol ?? "").toUpperCase(),
      assetType: t.assetType === "etf" ? "etf" : "stock",
      coinId: String(t.tokenCoinId ?? ""),
      symbol: String(t.tokenSymbol ?? ""),
      name: String(t.tokenName ?? ""),
      mint,
      decimals: typeof t.decimals === "number" ? t.decimals : null,
      issuerId: typeof t.issuerId === "string" ? t.issuerId : "unknown",
      issuerName: typeof t.issuerName === "string" ? t.issuerName : typeof t.issuerId === "string" ? t.issuerId : "Unknown",
      unitStatus: (st?.unitStatus ?? "UNVERIFIED") as UnitStatus,
      unitNote: st?.unitNote ?? "Not verified in S5",
      sourceUrl: st?.sourceUrl,
    } satisfies UniverseToken;
  });
}

function readJsonIfExists<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return null;
  }
}

export async function loadSnapshot(): Promise<{ snapshot: Snapshot; source: "remote" | "local" | "seed"; fallbackNotice: string | null }> {
  "use cache";
  cacheLife("minutes");
  if (CONFIG.dataSource === "remote" && CONFIG.snapshotRemoteUrl) {
    try {
      const res = await fetch(CONFIG.snapshotRemoteUrl, { next: { revalidate: 60 } });
      if (res.ok) {
        const snapshot = (await res.json()) as Snapshot;
        return { snapshot, source: "remote", fallbackNotice: null };
      }
    } catch {
      // Fall through to seed
    }
    const seed =
      readJsonIfExists<Snapshot>(path.join(DATA_DIR, "snapshot.seed.json")) ??
      readJsonIfExists<Snapshot>(path.join(DATA_DIR, "snapshot.json"));
    if (seed) {
      return {
        snapshot: seed,
        source: "seed",
        fallbackNotice: `Remote snapshot unavailable; showing saved snapshot from ${new Date(seed.updated * 1000).toISOString()}`,
      };
    }
  }

  const local =
    readJsonIfExists<Snapshot>(path.join(DATA_DIR, "snapshot.json")) ??
    readJsonIfExists<Snapshot>(path.join(DATA_DIR, "snapshot.seed.json"));
  if (local) {
    return { snapshot: local, source: "local", fallbackNotice: null };
  }

  return {
    snapshot: {
      v: 1,
      updated: Math.floor(Date.now() / 1000),
      market: { open: false, session: "closed", lastCloseDate: null },
      refSize: CONFIG.refSize,
      tokens: {},
      excluded: [],
      lastLive: null,
    },
    source: "seed",
    fallbackNotice: "No snapshot file found yet.",
  };
}

export async function loadTape(): Promise<Tape> {
  if (CONFIG.dataSource === "remote" && CONFIG.snapshotRemoteUrl) {
    const tapeUrl = CONFIG.snapshotRemoteUrl.replace(/snapshot\.json$/, "tape.json");
    try {
      const res = await fetch(tapeUrl, { next: { revalidate: 60 } });
      if (res.ok) return (await res.json()) as Tape;
    } catch {
      // Fall through to local/seed
    }
  }
  return (
    readJsonIfExists<Tape>(path.join(DATA_DIR, "tape.json")) ??
    readJsonIfExists<Tape>(path.join(DATA_DIR, "tape.seed.json")) ?? { v: 1, rows: [] }
  );
}
