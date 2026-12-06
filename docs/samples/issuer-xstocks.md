# Issuer Mechanics: Backed Finance / xStocks (`xstocks-ecosystem`)

- **Sources:** Backed Finance / xStocks documentation (`https://xstocks.com`, `https://backed.fi`) and Solana Token-2022 on-chain mint audit (`docs/samples/rpc-mint-audit.json`).
- **Token-to-share ratio:** 1:1 underlying equity backing held by regulated custodians, with corporate actions and dividends reflected via Token-2022 `scaledUiAmountConfig`.
- **On-chain mints observed (Solana):** All audited xStocks mints use `spl-token-2022` with `scaledUiAmountConfig`, `metadataPointer`, `permanentDelegate`, `defaultAccountState`, `pausableConfig`, `confidentialTransferMint`, `transferHook`, and `tokenMetadata`.
- **Multipliers observed (2026-12-06):**
  - Most equities: `~1.0004` to `~1.0170` (e.g. `NVDAx` = `1.001701`, `SPYx` = `1.005732`, `AAPLx` = `1.003269`), reflecting accumulated dividend reinvestment.
  - `TQQQx`: `2.008976` (2-for-1 split + dividend adjustment).
  - `STRCx`: `1.110787`.
  - `TSLAx`, `CRCLx`, `GLDx`, `AMZNx`, `COINx`: `1` (no multiplier shift).
- **Basis note:** `NVDAx` (+176.8 bps), `SPYx` (+128.7 bps), `TSLAx` (+109.0 bps), `QQQx` (+123.0 bps), `GOOGLx` (+161.9 bps) trade within normal weekend/off-hours spread vs Friday close.
