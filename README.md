![Walkthrough](public/screenshots/walkthrough.gif)

# Basis

**What does your on-chain exposure really cost to exit?** Basis is a Solana token radar that scores a curated universe of Solana tokens (basis points, grade, market state), exposes executable Jupiter quotes per token, checks an SPL/Token-2022 wallet's exit cost, and renders share cards. Next.js 16 + React 19 + Tailwind 4 + TypeScript.

**What it answers:** which tokens are healthy, what exposure really costs at each size, and what a wallet must sell to exit.

Data by CoinGecko API.

## Screenshots (live session, 2026-12-10)

Captured from a local run of the app (seed snapshot, no keys needed).

![Home](public/screenshots/home.png)
**Home** — The landing screen: a one-line value proposition ("what does your on-chain exposure really cost to exit?") plus the five core capabilities (executable cost at your size, a state label on every number, usable depth as a number, unit/corporate-action guard, wallet exit check) and an FAQ, so a visitor understands the product and where to start without reading docs.

![Radar](public/screenshots/radar.png)
**Radar** — Answers "which tokens are healthy?" at a glance: a scored universe (basis points, grade A–X, market state LIVE/INDICATIVE/STALE/EXCLUDED) so you stop guessing and see, per token, whether the on-chain price actually tracks the share.

![Executable ticket](public/screenshots/ticket.png)
**Executable ticket** — Answers "what does a trade really cost at my size?" Real Jupiter quotes at $500/$2k/$10k/$25k/$50k with usable depth and round-trip cost, exposing the gap between a mid-price quote and what you actually pay or receive.

![Wallet exit check](public/screenshots/wallet.png)
**Wallet exit check** — Answers "what must my wallet sell to exit?" Paste any Solana address (SPL or Token-2022) and see what each held tokenized stock clears at 25%/50%/100% exit versus the share price, including the slippage cost.

![Share card](public/screenshots/share.png)
**Share card** — Answers "how do I share a finding?" A portable, linkable card (opengraph image) for a token and size, so a single number — and the state behind it — can travel outside the app.

## How CoinGecko API is used

Every data figure traces to CoinGecko (token info, RWA universe, onchain token data). No keys are needed for a clean-clone run: the seed snapshot in `data/snapshot.seed.json` powers the radar. See `/coverage` for the unit status (88 VERIFIED / 16 UNVERIFIED).

## How Solana is used

Real DEX-routed quotes via Jupiter, wallet adapter + RPC reads for SPL and Token-2022 (exit simulation at 25/50/100%), mint-based token identity, and a demo wallet button.

## Scripts

- `npm run dev` — local dev server
- `npm run build` / `npm run start` — production
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`
- `npm run test` — Vitest (10 suites, 22 tests)
- `npm run verify` — typecheck + lint + test + build
- `npm run collect` — run collector (`scripts/collect.ts`) to refresh snapshot/tape

## Routes

- `/` — hero + CTA
- `/radar` — token radar
- `/ticket/[mint]` — executable ticket (Jupiter ladder, usable depth, z-score, best venue)
- `/asset/[symbol]` — asset comparison
- `/wallet` — wallet exit check (SPL + Token-2022, 25/50/100% exit sim)
- `/coverage`, `/methodology` — coverage and methodology
- `/share/[symbol]/[size]` — share card (opengraph image)
- API: `/api/radar`, `/api/state`, `/api/ticket/[mint]`, `/api/wallet`

## Environment

Copy `.env.example` to `.env.local`. Keys: `COINGECKO_API_KEY`, `FINNHUB_API_KEY`, `JUPITER_API_KEY`, `SOLANA_RPC_URL`, `DATA_SOURCE`, `SNAPSHOT_REMOTE_URL`, `NEXT_PUBLIC_SITE_URL`, `DEMO_WALLET`, and optional threshold overrides (`QUARANTINE_BPS`, `STATE_MAX_AGE_SEC`, `TOLERANCE_BPS`).

## Data

`data/` holds `unit-status.json`, `snapshot.seed.json`, `tape.seed.json`. Collector runs in `.github/workflows/collect.yml`. Set `DATA_SOURCE=remote` + `SNAPSHOT_REMOTE_URL` for production.

## Deployment

Vercel. `node >=20.9.0`. Skip branch `data` on deploy. See `docs/STATUS.md` for phase status and `docs/SPIKE-RESULTS.md`.

## License

MIT — see [LICENSE](LICENSE).