# Issuer Mechanics: Ondo Global Markets (`ondo-tokenized-assets`)

- **Sources:** Ondo Finance / Ondo Global Markets (`https://ondo.finance`) and Solana Token-2022 on-chain mint audit (`docs/samples/rpc-mint-audit.json`).
- **Token-to-share ratio:** 1:1 underlying equity/ETF backing via regulated broker-dealer/custody; dividends reinvested via Token-2022 `scaledUiAmountConfig` multiplier.
- **On-chain mints observed (Solana):** All audited `*on` mints use `spl-token-2022` with `scaledUiAmountConfig` (`NVDAon` = `1.002833`, `SPYon` = `1.009473`, `TLTon` = `1.056746`, `SNDKon` = `8`).
- **Liquidity note:** In Spike S2, Ondo Solana pools (`NVDAon` $11k reserve, `TSLAon` $2.9k reserve) are much thinner than xStocks/Backpack pools.
- **Unit suspect:** `SNDKon` has `scaledUiAmountConfig.multiplier = 8` (split/ratio adjustment).
