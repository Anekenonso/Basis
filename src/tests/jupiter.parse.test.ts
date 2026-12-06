import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { usdToRawBigInt } from "../lib/basis";
import { parseJupiterQuoteResponse } from "../lib/jupiter";

describe("jupiter quote parsing & BigInt scaling", () => {
  it("parses recorded Jupiter quote sample", () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "docs/samples/jup-quote-sample.json"), "utf8")
    );
    const parsed = parseJupiterQuoteResponse(raw, 8);
    expect(parsed.routeOk).toBe(true);
    expect(parsed.outUiAmount).toBeGreaterThan(0);
    expect(parsed.routeDexes.length).toBeGreaterThan(0);
  });

  it("scales USD to raw BigInt for 6, 8, and 9 decimals", () => {
    expect(usdToRawBigInt(1000, 100, 6)).toBe(10_000_000n);
    expect(usdToRawBigInt(1000, 100, 8)).toBe(1_000_000_000n);
    expect(usdToRawBigInt(1000, 100, 9)).toBe(10_000_000_000n);
  });
});
