import { describe, expect, it } from "vitest";
import { formatAge, formatBpsWithPct, isStaleSnapshot } from "../lib/freshness";

const NOW = 1_800_000_000;

describe("formatAge", () => {
  it("renders human ages", () => {
    expect(formatAge(NOW - 30, NOW)).toBe("just now");
    expect(formatAge(NOW - 5 * 60, NOW)).toBe("5 min ago");
    expect(formatAge(NOW - 11 * 3600, NOW)).toBe("11 h ago");
    expect(formatAge(NOW - 90 * 60, NOW)).toBe("1.5 h ago");
    expect(formatAge(NOW - 3 * 86400, NOW)).toBe("3 d ago");
  });

  it("never goes negative for future timestamps", () => {
    expect(formatAge(NOW + 600, NOW)).toBe("just now");
  });
});

describe("isStaleSnapshot", () => {
  it("flags an 11h-old snapshot as stale in both sessions", () => {
    expect(isStaleSnapshot(NOW - 11 * 3600, NOW, false)).toBe(true);
    expect(isStaleSnapshot(NOW - 11 * 3600, NOW, true)).toBe(true);
  });

  it("uses a tighter threshold while the market is open", () => {
    expect(isStaleSnapshot(NOW - 45 * 60, NOW, true)).toBe(true);
    expect(isStaleSnapshot(NOW - 45 * 60, NOW, false)).toBe(false);
    expect(isStaleSnapshot(NOW - 10 * 60, NOW, true)).toBe(false);
  });
});

describe("formatBpsWithPct", () => {
  it("shows bps with the % equivalent", () => {
    expect(formatBpsWithPct(19.5417)).toBe("+19.5 bps (+0.20%)");
    expect(formatBpsWithPct(-150)).toBe("-150.0 bps (-1.50%)");
    expect(formatBpsWithPct(null)).toBe("—");
  });
});
