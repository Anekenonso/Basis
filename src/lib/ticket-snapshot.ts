import { usableDepth } from "./basis";
import { CONFIG, LADDER_SIZES } from "./config";
import { zscore } from "./tape";
import type {
  BestVenueInfo,
  LadderPoint,
  Snapshot,
  Tape,
  TicketResponse,
  UniverseToken,
} from "./types";

/** Cheapest quoted venue for the same underlying, from snapshot figures. */
export function bestVenueFromSnapshot(
  snapshot: Snapshot,
  ticker: string
): BestVenueInfo | null {
  const peers = Object.values(snapshot.tokens)
    .filter(
      (t) =>
        t.ticker === ticker &&
        t.state !== "EXCLUDED" &&
        t.exec?.routeOk &&
        t.exec.buyCostBps !== null
    )
    .sort((a, b) => (a.exec!.buyCostBps ?? 999999) - (b.exec!.buyCostBps ?? 999999));

  const best = peers[0];
  if (!best) return null;
  const second = peers[1];
  return {
    mint: best.mint,
    symbol: best.symbol,
    issuerId: best.issuerId,
    issuerName: best.issuerName,
    buyCostBps: best.exec!.buyCostBps,
    marginBps:
      second && best.exec!.buyCostBps !== null && second.exec!.buyCostBps !== null
        ? Math.round((second.exec!.buyCostBps - best.exec!.buyCostBps) * 100) / 100
        : null,
    grade: best.grade,
  };
}

/**
 * Instant ticket payload built purely from the collector snapshot, so the
 * page renders immediately; the client then re-quotes live via the API.
 * Only the reference size has snapshot execution figures — other ladder
 * sizes are placeholders the live refresh fills in.
 */
export function buildSnapshotTicket(
  token: UniverseToken,
  snapshot: Snapshot,
  tape: Tape,
  toleranceBps: number = CONFIG.toleranceBps
): TicketResponse {
  const snapRow = snapshot.tokens[token.mint];
  const nowSec = Math.floor(Date.now() / 1000);

  const ladder: LadderPoint[] = LADDER_SIZES.map((n) => {
    const isRef = n === snapshot.refSize && snapRow?.exec?.routeOk;
    if (isRef && snapRow.exec) {
      return {
        n,
        routeOk: true,
        buyCostBps: snapRow.exec.buyCostBps,
        sellProceedsBps: snapRow.exec.sellProceedsBps,
        roundTripBps: snapRow.exec.roundTripBps,
        priceImpactPct: snapRow.exec.priceImpactPct ?? null,
        routeDexes: snapRow.exec.routeDexes ?? [],
        quoteAgeSec: Math.max(0, nowSec - snapRow.exec.quoteT),
        note: "Snapshot quote (reference size)",
      };
    }
    return {
      n,
      routeOk: false,
      buyCostBps: null,
      sellProceedsBps: null,
      roundTripBps: null,
      priceImpactPct: null,
      routeDexes: [],
      quoteAgeSec: null,
      note: snapRow?.exec?.routeOk
        ? "Live quote loading…"
        : "Not quoted in the latest snapshot at the reference size",
    };
  });

  const history = tape.rows.filter((r) => r.mint === token.mint).map((r) => r.raw);

  return {
    token,
    state: snapRow?.state ?? "STALE",
    stateReason: snapRow?.reason ?? "Not present in the latest snapshot",
    market: snapshot.market,
    rawBasisBps: snapRow?.rawBasisBps ?? null,
    reserveUsd: snapRow?.reserveUsd ?? null,
    vol24Usd: snapRow?.vol24Usd ?? null,
    ladder,
    usableDepth: usableDepth(
      ladder.map((l) => ({ n: l.n, roundTripBps: l.routeOk ? l.roundTripBps : null })),
      toleranceBps
    ),
    toleranceBps,
    // Display passthrough of the snapshot grade; semantics stay in grade.ts.
    grade: snapRow?.grade ?? "X",
    reasons: snapRow?.gradeReasons ?? [],
    flags: snapRow?.flags ?? [],
    bestVenue: bestVenueFromSnapshot(snapshot, token.ticker),
    zScore: zscore(history, snapRow?.rawBasisBps ?? 0),
    asOf: snapshot.updated,
    notes: [],
    source: "snapshot",
    snapshotUpdated: snapshot.updated,
  };
}
