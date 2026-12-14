# Basis

**What does your on-chain exposure really cost to exit?** Basis is a Solana token radar that scores a curated universe of Solana tokenized stocks and ETFs (basis points, grade, market state), exposes executable Jupiter quotes per token, checks an SPL/Token-2022 wallet's exit cost, and renders share cards. Next.js 16 + React 19 + Tailwind 4 + TypeScript.

**What it answers:** which tokens are healthy, what exposure really costs at each size, and what a wallet must sell to exit.

Data by CoinGecko API · derived basis & US market state via Finnhub · executable quotes via Jupiter · wallet holdings via Solana RPC.

- **Live app:** https://basis-beryl.vercel.app/
- **Demo video (2:21):** https://youtu.be/7E7yB6AsPk4

## Live session of Basis Walkthrough

Five core capabilities: executable cost at your size, a state label on every number, usable depth as a number, unit/corporate-action guard, and wallet exit check.

![Radar](public/screenshots/Screenshot%202026-12-14%20rader.png)
**Radar** — Answers "which tokens are healthy?" 
At a glance: a scored universe (basis points, grade A–X, market state LIVE/INDICATIVE/STALE/EXCLUDED) so you stop guessing and see, per token, whether the on-chain price actually tracks the share.

![Executable ticket](public/screenshots/Screenshot%202026-12-14%20executable%20check.png)
**Executable ticket** — Answers "what does a trade really cost at my size?" 
Real Jupiter quotes at $500/$2k/$10k/$25k/$50k with usable depth and round-trip cost, exposing the gap between a mid-price quote and what you actually pay or receive.

![Wallet exit check](public/screenshots/Screenshot%202026-12-14%20wallet%20section.png)
**Wallet exit check** — Answers "what must my wallet sell to exit?" 
Paste any Solana address (SPL or Token-2022) and see what each held tokenized stock clears at 25%/50%/100% exit versus the share price, including the slippage cost, with a portfolio summary (mid total, clearable total, slippage). The **demo simulation** button is not a real wallet exit: it takes up to 8 verified positions held by a public whale-scale wallet and caps each at $2,500 mid value before applying the sell %, quoted live on Jupiter — labelled as a simulation in the UI. Pasting that wallet's address manually scans its real, uncapped positions.

Findings are also shareable as a portable, linkable card (opengraph image, downloadable as a PNG) for a token and size, so a single number — and the state behind it — can travel outside the app.

## Quickstart (run it locally)

**Requires Node.js >= 20.9.0** (Node 22 LTS recommended; see `engines` in
`package.json`) and npm.

```bash
git clone https://github.com/Anekenonso/Basis.git
cd Basis
cp .env.example .env.local   # defaults are fine — no keys needed to start
npm ci --legacy-peer-deps
npm run dev
```

Then open **http://localhost:3000**. Success check: the landing page loads
with the hero and live-proof panel, and http://localhost:3000/radar shows
the token radar (grades, basis in bps, market-state labels) powered by the
committed seed snapshot — no API keys required for these snapshot-backed
pages. Live features need keys/endpoints in `.env.local`: the wallet check
requires `SOLANA_RPC_URL`, and the collector (`npm run collect`) requires
CoinGecko + Finnhub keys (Jupiter key optional). See
[Environment](#environment) below.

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
- `/ticket/[mint]` — executable ticket (Jupiter ladder, usable depth, z-score, best venue), e.g. `/ticket/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh` (NVDA xStock)
- `/asset/[symbol]` — asset comparison, e.g. `/asset/nvdax`
- `/wallet` — wallet exit check (SPL + Token-2022, 25/50/100% exit sim, portfolio summary, capped demo simulation)
- `/coverage`, `/methodology` — coverage and methodology
- `/share/[symbol]/[size]` — share card (opengraph image, downloadable PNG), e.g. `/share/nvdax/10000` ($10,000 size)
- API: `/api/radar`, `/api/state`, `/api/ticket/[mint]` (e.g. `/api/ticket/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh`), `/api/wallet`

## Environment

Copy `.env.example` to `.env.local` (`cp .env.example .env.local`); every
variable in `.env.example` is listed here, and all can be left empty for a
snapshot-backed local run. Keys/endpoints: `COINGECKO_API_KEY`,
`COINGECKO_API_BASE` (optional CoinGecko base-URL override), `FINNHUB_API_KEY`,
`JUPITER_API_KEY`, `JUPITER_API_BASE` (optional Jupiter base-URL override),
`SOLANA_RPC_URL`. Data/site: `DATA_SOURCE`, `SNAPSHOT_REMOTE_URL`,
`NEXT_PUBLIC_SITE_URL`, `DEMO_WALLET`. Optional methodology threshold
overrides: `QUARANTINE_BPS`, `STATE_MAX_AGE_SEC`, `TOLERANCE_BPS`.

## Data

`data/` holds six files: `universe.json` (curated tokenized-stock/ETF
universe), `unit-status.json` (per-token unit verification),
`snapshot.json` + `tape.json` (latest collector output committed on `main`),
and `snapshot.seed.json` + `tape.seed.json` (seed fallbacks that power a
clean-clone run with no keys). Collector runs in
`.github/workflows/collect.yml` and publishes fresh `snapshot.json`/`tape.json`
to the `data` branch. Set `DATA_SOURCE=remote` + `SNAPSHOT_REMOTE_URL` for
production so the site serves the collector's data branch, not the snapshot
committed on `main`.

## Deployment

Live: https://basis-beryl.vercel.app/. Vercel (Node >= 20.9.0, see Quickstart). Skip branch `data` on deploy (Ignored Build Step). See `docs/STATUS.md` for phase status and `docs/SPIKE-RESULTS.md`.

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

