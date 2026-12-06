# Issuer Mechanics: Backpack Securities (`backpack-securities-ecosystem`)

- **Sources:** Backpack Exchange / Backpack Securities (`https://backpack.exchange`) and Solana Token-2022 on-chain mint audit (`docs/samples/rpc-mint-audit.json`).
- **Token-to-share ratio:** 1:1 redeemable claim on underlying shares held in regulated custody; dividends auto-reinvested via rebase/multiplier on ex-dividend date; stock splits adjust multiplier.
- **Transfers & DeFi:** Wallet-to-wallet transfers and Solana DeFi composability supported; initial issuance/redemption subject to jurisdiction eligibility.
- **On-chain mints observed (Solana):** All audited Backpack mints use `spl-token-2022` with `scaledUiAmountConfig`, `metadataPointer`, `permanentDelegate`, `defaultAccountState`, `pausableConfig`, `confidentialTransferMint`, `transferHook`, `tokenMetadata`.
- **Unit suspect:** `sndk` has `scaledUiAmountConfig.multiplier = 8.000000558310388` and `rawBasisBps = +73,722.1 bps` (~8.37x vs Finnhub `SNDK`), requiring `UNVERIFIED` / quarantine until split/multiplier pricing convention is verified.
