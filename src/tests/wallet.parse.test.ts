import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseTokenAccountsResult } from "../lib/wallet";

describe("wallet token account parsing", () => {
  it("parses Token-2022 and SPL recorded samples, drops zero balances, and reads scaled uiAmountString", () => {
    const t2022Raw = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "docs/samples/rpc-wallet-t2022-sample.json"), "utf8")
    );
    const splRaw = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "docs/samples/rpc-wallet-spl-sample.json"), "utf8")
    );

    const t2022 = parseTokenAccountsResult(t2022Raw, "spl-token-2022");
    const spl = parseTokenAccountsResult(splRaw, "spl-token");

    expect(t2022.length).toBeGreaterThan(0);
    expect(t2022.every((h) => h.uiAmount > 0 && h.rawAmount !== "0")).toBe(true);
    expect(spl.every((h) => h.uiAmount > 0 && h.rawAmount !== "0")).toBe(true);

    // Verify uiAmountString (scaled) vs rawAmount for NVDAx in S7 sample
    const nvdax = t2022.find((h) => h.mint === "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh");
    expect(nvdax).toBeDefined();
    expect(nvdax!.uiAmount).toBeGreaterThan(Number(nvdax!.rawAmount) / 10 ** nvdax!.decimals);
  });
});
