![Walkthrough](public/screenshots/walkthrough.gif)

# Basis

**What does your on-chain exposure really cost to exit?** Basis is a Solana token radar that scores a curated universe of Solana tokenized stocks and ETFs (basis points, grade, market state), exposes executable Jupiter quotes per token, checks an SPL/Token-2022 wallet's exit cost, and renders share cards. Next.js 16 + React 19 + Tailwind 4 + TypeScript.

**What it answers:** which tokens are healthy, what exposure really costs at each size, and what a wallet must sell to exit.

Data by CoinGecko API · derived basis & US market state via Finnhub · executable quotes via Jupiter · wallet holdings via Solana RPC.

## Live session of Basis Walkthrough

> **Screenshots are stale:** captured 2026-12-10, before the current UI and
> data refreshes. Treat them as layout references only — numbers and some
> screens have changed. Refresh during a US session before submitting.

![Home](public/screenshots/home.png)
**Home** — "what does your on-chain exposure really cost to exit?"
Plus the five core capabilities (executable cost at your size, a state label on every number, usable depth as a number, unit/corporate-action guard, wallet exit check) and an FAQ, so a visitor understands the product and where to start without reading docs.

![Radar](public/screenshots/radar.png)
**Radar** — Answers "which tokens are healthy?" 
At a glance: a scored universe (basis points, grade A–X, market state LIVE/INDICATIVE/STALE/EXCLUDED) so you stop guessing and see, per token, whether the on-chain price actually tracks the share.

![Executable ticket](public/screenshots/ticket.png)
**Executable ticket** — Answers "what does a trade really cost at my size?" 
Real Jupiter quotes at $500/$2k/$10k/$25k/$50k with usable depth and round-trip cost, exposing the gap between a mid-price quote and what you actually pay or receive.

![Wallet exit check](public/screenshots/wallet.png)
**Wallet exit check** — Answers "what must my wallet sell to exit?" 
Paste any Solana address (SPL or Token-2022) and see what each held tokenized stock clears at 25%/50%/100% exit versus the share price, including the slippage cost, with a portfolio summary (mid total, clearable total, slippage). The **demo simulation** button is not a real wallet exit: it takes up to 8 verified positions held by a public whale-scale wallet and caps each at $2,500 mid value before applying the sell %, quoted live on Jupiter — labelled as a simulation in the UI. Pasting that wallet's address manually scans its real, uncapped positions.

![Share card](public/screenshots/share.png)
**Share card** — Answers "how do I share a finding?" 
A portable, linkable card (opengraph image) for a token and size, so a single number — and the state behind it — can travel outside the app.

## How CoinGecko API is used

CoinGecko is the source for the tokenized-stock universe and the onchain
market data behind the radar: RWA/token discovery, and per-token pool mid
price, reserve, and volume via the onchain `tokens/multi` endpoint in the
collector (`scripts/collect.ts`). It is **not** the source of every figure:

- **Finnhub** provides the US share reference quotes and market status.
  Only derived values are shown or stored (basis in bps, market state) —
  raw Finnhub reference prices are never displayed or persisted.
- **Jupiter** provides the executable buy/sell quotes (ticket ladder and
  wallet exit simulation).
- **Solana RPC** (`getTokenAccountsByOwner`, SPL + Token-2022) provides
  wallet holdings for the exit check.

No keys are needed for a clean-clone run of the snapshot-backed pages: the
seed snapshot in `data/snapshot.seed.json` powers the radar. Live features
need keys/endpoints: the wallet check requires `SOLANA_RPC_URL`, and the
collector requires CoinGecko + Finnhub keys (Jupiter key optional). See
`/coverage` for live unit status. Counts move with each collector run —
as of 13 Dec 2026 the radar tracked 83 tokens (23 quoted, 21 quarantined);
the underlying universe file lists 104 assets (88 VERIFIED / 16 UNVERIFIED
units), of which only those with usable pools are tracked in a snapshot.

## How Solana is used

Real DEX-routed quotes via Jupiter, wallet adapter + RPC reads for SPL and Token-2022 (exit simulation at 25/50/100%, streamed with reading/quoting progress), mint-based token identity, and a clearly-labelled capped demo simulation (see Wallet exit check above).

## Scripts

- `npm run dev` — local dev server
- `npm run build` / `npm run start` — production
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`
- `npm run test` — Vitest (49 tests)
- `npm run verify` — build + typecheck + lint + test (build first: a clean clone has no Next-generated types until `next build` creates them)
- `npm run collect` — run collector (`scripts/collect.ts`) to refresh snapshot/tape

## Routes

- `/` — hero + CTA
- `/radar` — token radar
- `/ticket/[mint]` — executable ticket (Jupiter ladder, usable depth, z-score, best venue)
- `/asset/[symbol]` — asset comparison
- `/wallet` — wallet exit check (SPL + Token-2022, 25/50/100% exit sim, portfolio summary, capped demo simulation)
- `/coverage`, `/methodology` — coverage and methodology
- `/share/[symbol]/[size]` — share card (opengraph image)
- API: `/api/radar`, `/api/state`, `/api/ticket/[mint]`, `/api/wallet`

## Environment

Copy `.env.example` to `.env.local`. Keys: `COINGECKO_API_KEY`, `FINNHUB_API_KEY`, `JUPITER_API_KEY`, `SOLANA_RPC_URL`, `DATA_SOURCE`, `SNAPSHOT_REMOTE_URL`, `NEXT_PUBLIC_SITE_URL`, `DEMO_WALLET`, and optional threshold overrides (`QUARANTINE_BPS`, `STATE_MAX_AGE_SEC`, `TOLERANCE_BPS`).

## Data

`data/` holds `unit-status.json`, `snapshot.seed.json`, `tape.seed.json`. Collector runs in `.github/workflows/collect.yml`. Set `DATA_SOURCE=remote` + `SNAPSHOT_REMOTE_URL` for production.

## Deployment

Live: https://basis-beryl.vercel.app/. Vercel. `node >=20.9.0+`. Skip branch `data` on deploy. See `docs/STATUS.md` for phase status and `docs/SPIKE-RESULTS.md`.

## Roadmap (planned, not built)

Basis is built to keep going after the hackathon. Planned, in rough order:

- **Alerts & watchlists** — follow a token and get pinged when its grade,
  state, or executable cost at your size moves.
- **Historical basis charts** — the collector already records snapshots;
  chart basis and round-trip cost over time per token and issuer.
- **More issuers & coverage** — widen the tracked universe as new Solana
  tokenized-stock issuers and pools appear, keeping the same unit
  quarantine rules.
- **Public API** — read-only endpoints for grades, basis, and executable
  cost so other tools can embed the radar's numbers.
- **Shareable findings** — richer share cards (this card, downloadable as
  an image) and periodic "state of executable basis" reports.

None of this is built yet; it is intent, not a promise of dates.

## License

MIT — see [LICENSE](LICENSE).