# Basis — Build Status

Last updated: 2026-12-06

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

## Verified
- `npm run verify`: `tsc --noEmit` (0 errors), `eslint` (0 errors), `vitest run` (10 files, 22 tests passed), `next build` (all 13 routes built cleanly).

## Next
- Push `main` to GitHub, trigger the `collect` GitHub Actions workflow once to populate the `data` branch, and deploy to Vercel (with `DATA_SOURCE=remote` and `SNAPSHOT_REMOTE_URL` pointing to `raw.githubusercontent.com/.../data/snapshot.json`).
- Capture live US-session screenshots/video during Mon 7 Dec – Fri 11 Dec regular session (14:30–21:00 UTC) and finalize README + submission.
