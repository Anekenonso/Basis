# Basis — Build Status

Last updated: 2026-12-12

## Done
- **Phase 0 (Spikes & Collector):**
  - Completed Spikes S0–S7; recorded `GO-FULL` in `docs/SPIKE-RESULTS.md` and `docs/COMPETITOR-NOTES.md`.
  - Ken approved all 4 gate items (derived-only reference display, quarantine `sndk`/`sndkon`/`tqqqx` + exclude `spcx`/`ant`/`openai`/`secz`/`skhy`, `DEMO_WALLET = 9U76mo3WuP28s4kYJ9CMH1CiQh6Ph3r5Zg5awZM5vMQd`, default thresholds).
  - Created `data/unit-status.json` (`88 VERIFIED`, `16 UNVERIFIED`), `scripts/collect.ts`, and `.github/workflows/collect.yml`.
  - Ran `scripts/collect.ts` (`104` tokens, `24/24` executable quotes, `0` failures) and seeded `data/snapshot.seed.json` & `data/tape.seed.json`.
- **Phase 1 (Core Library, Radar, Methodology, Coverage):**
  - Implemented `src/lib/` (`config.ts`, `types.ts`, `limiter.ts`, `http.ts`, `basis.ts`, `market-state.ts`, `grade.ts`, `tape.ts`, `coingecko.ts`, `finnhub.ts`, `jupiter.ts`, `snapshot.ts`, `wallet.ts`).
  - Implemented all 10 unit test suites in `src/tests/` (`22 / 22` passing).
  - Built `/`, `/coverage`, `/methodology`, `/api/radar`, `/api/state`.
- **Phase 2 (Executable Ticket, Asset Comparison, Share Cards):**
  - Built `/api/ticket/[mint]` (5-size Jupiter ladder, 30s cache, usable depth, z-score, best venue), `/ticket/[mint]`, `/asset/[symbol]`, `/share/[symbol]/[size]`, and `opengraph-image.tsx`.
- **Phase 3 (Wallet Exit Check):**
  - Built `POST /api/wallet`, `src/components/WalletPanel.tsx`, and `/wallet` (SPL + Token-2022 `jsonParsed` reads, `uiAmountString` scaling, `25%/50%/100%` exit simulation, demo wallet button).

## Since 2026-12-06
- **Deployed:** live at https://basis-beryl.vercel.app/ (Vercel; collector
  publishes snapshots to the `data` branch via `.github/workflows/collect.yml`
  and `refresh.yml`). The "deploy next" step below is done — kept for history.
- **Wallet demo reworked (2026-12-12):** the configured demo wallet turned
  out to be whale-scale (~$4M/position; most full-size exits not executable,
  20+ sequential quotes). The demo button now runs a clearly-labelled
  **capped simulation**: up to 8 verified positions actually held by that
  wallet, largest reserve first, each capped at $2,500 mid value before the
  sell % is applied, quoted live on Jupiter. No realistic thousands-scale
  public wallet was found in repo/live data: the S7 alternative
  `3x86a8mi6ryFNYjAr822YSh6KRGq1YGBJLxoUjx2VUYh` ("8 holdings, clean demo
  size") was checked live on 2026-12-12 and is also whale-scale (9 in-scope
  holdings, largest position ~$10M mid, 5 of 9 not executable at full size),
  so no address was swapped in. Pasting any address manually,
  including the demo wallet's, still scans real uncapped positions.
  Wallet UI also gained streamed reading/quoting progress, dimmed stale
  results on sell-% change, a portfolio summary (mid / clearable /
  slippage), responsive card+table layouts, and a themed wallet-adapter
  button (adapter CSS now imported from the app route, not `src/components`).
- **Docs truth pass (2026-12-12):** README no longer claims every figure
  traces to CoinGecko (Finnhub = derived basis/state, Jupiter = executable
  quotes, Solana RPC = holdings); `npm run verify` now builds before
  typechecking so a clean clone passes; `npm run collect` script added
  (README already documented it); CI workflow added
  (`.github/workflows/ci.yml`).
- **Screenshots are stale** (captured 2026-12-10, predate current UI/data) —
  flagged in README; refresh during a US session.

## Verified
- 2026-12-06: `npm run verify` (typecheck, lint, 10 test files / 22 tests,
  build) passed. Superseded by the 2026-12-12 verify order above
  (build + typecheck + lint + test, 11 suites / 25 tests).

## Next
- Record demo video in the Mon 14 Dec US session (14:30-21:00 UTC) and
  refresh README screenshots/GIF against the live app.
- Finalize submission before 2026-12-15 23:59 UTC; run secrets audit and
  red-team (file 08.5) before submit.
