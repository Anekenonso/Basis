# Competitor & Builder Kit Overlap Notes (Spike S0)

Date: 2026-12-06

## Builder Kit Recipes (`cg-growth/content/hackathon-kits/long-tail-builder-kit/site/KIT.md`)

1. **`consumer-wallet`** (Consumer Apps): Wallet balances from `/onchain/wallets/{address}/balances?networks=solana`, `tokens/multi` for logos, Token Info for safety, wallet PnL.
2. **`market-agent`** (AI Agents): News, insights, movers linked to wallet holdings via `related_coin_ids` and `market_chart/range`.
3. **`trading-screener`** (Trading): `/onchain/pools/megafilter` on Solana, Token Info, top holders, top traders + wallet PnL -> signal score and Buy/Watch/Avoid decision.
4. **`rwa-analytics`** (Analytics): Tokenization share from `/coins/categories`, every issuer of one stock via `/rwas/{id}`, issuer leaderboard, Solana pools per token.

## Competitor Matrix

| Project | Track | What it shows | Endpoints used | Executable cost at size? | Reference-price state handling (LIVE / INDICATIVE / STALE)? | Unit / corporate-action quarantine? | Wallet exit check (sell whole position)? | Size ladder & usable depth? |
|---|---|---|---|---|---|---|---|---|
| **Builder Kit `rwa-analytics`** | Analytics | Issuer comparison per stock, issuer leaderboard, Solana pools | `/coins/categories`, `/rwas/{id}` | No | No | No | No | No |
| **Builder Kit `trading-screener`** | Trading | Solana pool screener with signal score | `/onchain/pools/megafilter`, token info, top holders/traders | No | No | No | No | No |
| **StockSplit** (`Maximusdigitals/stocksplit`) | Analytics | Issuer-vs-issuer spread, cheapest issuer per unit, 14-day gap chart | CoinGecko RWA endpoints | No (mid/aggregated price only) | No | No | No | No |
| **24/7 Macro** (`jfiora/longtail-coingeckoXsuperteam`) | Trading / Mobile | Overnight/weekend drift vs NYSE close, paper thesis Memo on devnet | `/rwas/markets`, `/rwas/{id}/market_chart`, token pools/trades | No | Partial (weekend vs session proxy, no STALE/EXCLUDED) | No | No (paper thesis Memo only) | No |
| **LongTail Radar** (`wayangprint/longtail-radar`) | Analytics | Overnight gap vs last NYSE close (7d hourly anchor), fresh-pool quality score | `/coins/markets?category=tokenized-stock`, `market_chart`, GeckoTerminal new/trending | No | No (anchor from CoinGecko hourly, no live US stock ref) | No | No | No |
| **TailScope** (`beaaan/tailscope-solana`) | Trading | General Solana long-tail execution depth, wash-trade forensics, SPL/Token-2022 audit, LP carry & IL | GeckoTerminal trending/new/search/ohlcv/trades, Jupiter quote, Solana RPC | Yes (general long-tail tokens, not stock-ref basis) | No (no US stock reference price or market-session state) | Partial (SPL/Token-2022 authority audit, no stock-ratio quarantine) | No | Yes (swap depth curve, no stock-basis usable depth) |

## One-Sentence Differentiator

**Basis is the only Solana tokenized-stock tool that pairs real size-ladder executable quotes (and usable depth) against a live, state-gated US share reference price, quarantines unit/corporate-action outliers, and lets any wallet check what its actual stock holdings would clear at right now.**
