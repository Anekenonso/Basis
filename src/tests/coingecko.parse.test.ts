import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseTokensMultiResponse } from "../lib/coingecko";

describe("coingecko tokens/multi parsing", () => {
  it("parses recorded tokens/multi sample", () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "docs/samples/cg-tokens-multi-sample.json"), "utf8")
    );
    const parsed = parseTokensMultiResponse(raw);
    expect(parsed.length).toBeGreaterThan(0);
    expect(parsed[0].mint).toBeTruthy();
  });

  it("turns missing fields into null rather than 0", () => {
    const parsed = parseTokensMultiResponse({
      data: [
        {
          id: "solana_test",
          attributes: {
            address: "TestMint111",
            price_usd: null,
            total_reserve_in_usd: "",
            volume_usd: { h24: null },
          },
        },
      ],
    });
    expect(parsed[0].pMid).toBeNull();
    expect(parsed[0].reserveUsd).toBeNull();
    expect(parsed[0].vol24Usd).toBeNull();
  });
});
