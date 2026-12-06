import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseFinnhubQuote, parseMarketStatus } from "../lib/finnhub";

describe("finnhub parsing", () => {
  it("parses recorded market status sample", () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "docs/samples/finnhub-market-status.json"), "utf8")
    );
    const parsed = parseMarketStatus(raw);
    expect(parsed.isOpen).toBe(false);
    expect(parsed.session).toBe("closed");
  });

  it("parses recorded quote sample and computes stale age", () => {
    const quotes = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "docs/samples/finnhub-quotes-sample.json"), "utf8")
    );
    const nvda = parseFinnhubQuote(quotes.NVDA, quotes.NVDA.t + 300);
    expect(nvda.price).toBeGreaterThan(0);
    expect(nvda.quoteAgeSec).toBe(300);
  });
});
