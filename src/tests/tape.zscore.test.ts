import { describe, expect, it } from "vitest";
import { sampleZScoreValue, zscore } from "../lib/tape";

describe("tape zscore (Test vector 5)", () => {
  it("computes sample mean, sd, and z-score accurately", () => {
    const res = sampleZScoreValue([10, 12, 8, 11, 9], 14);
    expect(res).toEqual({ mean: 10.0, sd: 1.5811, z: 2.5298 });
  });

  it("returns not enough history yet when n < 30", () => {
    const res = zscore([10, 12, 8, 11, 9], 14);
    expect(res.z).toBeNull();
    expect(res.n).toBe(5);
    expect(res.label).toBe("not enough history yet");
  });

  it("labels unusual when n >= 30 and abs(z) >= 2", () => {
    const hist = Array.from({ length: 30 }, (_, i) => (i % 2 === 0 ? 10 : 12));
    const res = zscore(hist, 20);
    expect(res.n).toBe(30);
    expect(res.z).not.toBeNull();
    expect(Math.abs(res.z!)).toBeGreaterThanOrEqual(2);
    expect(res.label).toBe("unusual for this token");
  });
});
