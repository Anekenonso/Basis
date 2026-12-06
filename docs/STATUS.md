# Basis — Build Status

Last updated: 2026-12-06

## Done
- Read all handoff pack files (`Build-plan/00-START-HERE.md` to `08-SUBMISSION-AND-HUMAN-TODO.md`).
- **Spike S0 (Overlap check):** Inspected Builder Kit `KIT.md` and competitor repos (`StockSplit`, `24/7 Macro`, `LongTail Radar`, `TailScope`). Recorded matrix and one-sentence differentiator in `docs/COMPETITOR-NOTES.md`.
- **Spike S3.1 / S4.1 / S6.2 (Public docs check):** Confirmed Finnhub free tier (60 req/min, personal/non-commercial use), Jupiter `/swap/v1/quote` fields (`outAmount`, `priceImpactPct`, `routePlan`) and free tier (1 RPS / 60 RPM with key), and NYSE/Nasdaq December 2026 schedule (no closures 3–15 Dec; Christmas Eve early close 24 Dec, Christmas Day closed 25 Dec).
- Scaffolded Next.js 16.5.0 app in repo root with pinned dependencies (`recharts@3.11.3`, `zod@4.6.7`, `@solana/web3.js@1.99.0`, wallet-adapter packages, `tsx@4.23.15`, `vitest@5.1.2`).
- Created `.env.example`, `vercel.json`, and `docs/STATUS.md`.

## Verified
- `node -v`: `v24.19.0`, `npm -v`: `11.17.0`.
- `docs/COMPETITOR-NOTES.md` written from live GitHub API / raw README fetches.

## Blocked / Waiting on Ken
- **Keys & Accounts (needed to run Spikes S1–S7):**
  1. `COINGECKO_API_KEY` (Analyst plan) — needed for S1, S2, S4, S5
  2. `FINNHUB_API_KEY` (free tier) — needed for S3, S5, S6
  3. `JUPITER_API_KEY` (free tier from portal.jup.ag) — needed for S4, S7
  4. `SOLANA_RPC_URL` (free tier RPC URL) — needed for S5, S7
  5. Public GitHub repo Actions secrets/vars + Vercel project setup
- **Approvals (after Spikes S1–S7):** S3 display decision, S5 `data/unit-status.json`, any threshold changes, `DEMO_WALLET`.

## Next
- Run Spikes S1–S7 once keys are provided in `.env.local` (or environment), save raw responses in `docs/samples/`, write `docs/SPIKE-RESULTS.md`, and stop for gate approval.
