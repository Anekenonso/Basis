import { round4 } from "./basis";
import type { Tape, TapeRow } from "./types";

export function appendTapeRows(tape: Tape, newRows: TapeRow[], maxRows = 25000): Tape {
  const combined = [...tape.rows, ...newRows];
  if (combined.length > maxRows) {
    return { v: 1, rows: combined.slice(combined.length - maxRows) };
  }
  return { v: 1, rows: combined };
}

/** Below this many tape rows a z-score is not shown (z stays null). */
export const MIN_ZSCORE_N = 30;

export function zscore(
  history: number[],
  current: number
): { z: number | null; n: number; label: string } {
  const n = history.length;
  if (n < MIN_ZSCORE_N) {
    return { z: null, n, label: "not enough history yet" };
  }
  const mean = history.reduce((a, b) => a + b, 0) / n;
  const variance = history.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1);
  const sd = Math.sqrt(variance);
  if (sd === 0) {
    return { z: 0, n, label: "normal for this token" };
  }
  const z = round4((current - mean) / sd);
  const label = Math.abs(z) >= 2 ? "unusual for this token" : "normal for this token";
  return { z, n, label };
}

export function sampleZScoreValue(history: number[], current: number): { mean: number; sd: number; z: number } | null {
  if (history.length < 2) return null;
  const mean = history.reduce((a, b) => a + b, 0) / history.length;
  const variance = history.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (history.length - 1);
  const sd = Math.sqrt(variance);
  if (sd === 0) return { mean: round4(mean), sd: 0, z: 0 };
  return { mean: round4(mean), sd: round4(sd), z: round4((current - mean) / sd) };
}
