import fs from "node:fs";
import { cacheLife } from "next/cache";
import path from "node:path";
import { parseUnitMultiplier } from "./basis";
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
      unitMultiplier: parseUnitMultiplier(
        st?.unitNote,
        st?.unitMultiplier ?? st?.multiplier
      ),
      issuerControlledFeatures:
        typeof st?.issuerControlledFeatures === "boolean"
          ? st.issuerControlledFeatures
          : undefined,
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

function isValidSnapshot(value: unknown): value is Snapshot {
  if (!value || typeof value !== "object") return false;
  const s = value as Record<string, unknown>;
  return (
    s.v === 1 &&
    typeof s.updated === "number" &&
    s.updated > 0 &&
    !!s.tokens &&
    typeof s.tokens === "object" &&
    !!s.market &&
    typeof s.market === "object"
  );
}

function isValidTape(value: unknown): value is Tape {
  if (!value || typeof value !== "object") return false;
  const t = value as Record<string, unknown>;
  return t.v === 1 && Array.isArray(t.rows);
}

/** tape.json sits next to snapshot.json on the data branch. */
export function tapeUrlFor(snapshotRemoteUrl: string): string {
  return snapshotRemoteUrl.replace(/[^/]+$/, "tape.json");
}

export async function loadSnapshot(): Promise<{ snapshot: Snapshot; source: "remote" | "local" | "seed"; fallbackNotice: string | null }> {
  "use cache";
  cacheLife("minutes");
  let remoteProblem: string | null = null;
  if (CONFIG.dataSource === "remote") {
    if (!CONFIG.snapshotRemoteUrl) {
      remoteProblem = "DATA_SOURCE=remote but SNAPSHOT_REMOTE_URL is not set";
    } else {
      try {
        const res = await fetch(CONFIG.snapshotRemoteUrl, { next: { revalidate: 60 } });
        if (res.ok) {
          const snapshot: unknown = await res.json();
          if (isValidSnapshot(snapshot)) {
            return { snapshot, source: "remote", fallbackNotice: null };
          }
          remoteProblem = "remote snapshot failed validation";
        } else {
          remoteProblem = `remote snapshot fetch returned HTTP ${res.status}`;
        }
      } catch {
        remoteProblem = "remote snapshot fetch failed";
      }
    }
    const seed =
      readJsonIfExists<Snapshot>(path.join(DATA_DIR, "snapshot.seed.json")) ??
      readJsonIfExists<Snapshot>(path.join(DATA_DIR, "snapshot.json"));
    if (seed) {
      return {
        snapshot: seed,
        source: "seed",
        fallbackNotice: `Remote snapshot unavailable (${remoteProblem}); showing saved snapshot from ${new Date(seed.updated * 1000).toISOString()}`,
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
    const tapeUrl = tapeUrlFor(CONFIG.snapshotRemoteUrl);
    try {
      const res = await fetch(tapeUrl, { next: { revalidate: 60 } });
      if (res.ok) {
        const tape: unknown = await res.json();
        if (isValidTape(tape)) return tape;
      }
    } catch {
      // Fall through to local/seed
    }
  }
  return (
    readJsonIfExists<Tape>(path.join(DATA_DIR, "tape.json")) ??
    readJsonIfExists<Tape>(path.join(DATA_DIR, "tape.seed.json")) ?? { v: 1, rows: [] }
  );
}
