# Basis — 3-Minute Demo Video Script (Live Clickthrough)

Record during a US session (Fri 11 Dec or Mon 14 Dec, 14:30–21:00 UTC). Public, ≤ 3:00, tested logged out. Tone: calm, precise. No buy/sell/arbitrage wording. One question drives the video: "What does your on-chain exposure really cost to exit?"

Prep: open https://basis-beryl.vercel.app/ in a clean browser, 1280x900, 30 fps capture. The wallet step uses the "Try demo simulation" button (capped simulation — see below); no address to paste. Pick one LIVE token from the radar to use for the ticket and share steps.

## 0:00 – 0:15  Opening
- Action: load home page; scroll slowly top to bottom.
- Narration: "Tokenized stocks trade on Solana around the clock, but the share they track does not. If you hold one, the mid-price will not tell you what it costs to get out at your size, whether the token still tracks the share, or what your wallet would clear. Basis answers one question: what does your on-chain exposure really cost to exit?"
- On screen: tagline, five capability bullets, FAQ.

## 0:15 – 0:50  Radar
- Action: click "Radar" in nav. Scroll the table top to bottom. Hover one row.
- Narration: "The radar scores a curated universe of tokenized stocks. The universe and onchain pool data come from CoinGecko; the share reference behind the basis comes from Finnhub as a derived figure, and executable quotes come from Jupiter. Each row shows a basis in basis points, a grade A to X, and a state: LIVE, INDICATIVE, STALE, or EXCLUDED. LIVE means the US market is open and both prices are fresh. Tokens that fail unit checks are quarantined with a visible reason, never shown as a fake edge. Eighty-eight verified, sixteen excluded on the coverage page."
- Click: open one quarantined token's coverage link (optional).

## 0:50 – 1:30  Executable ticket
- Action: click a LIVE token row → /ticket/[mint]. Scroll the ladder table. Point at usable depth.
- Narration: "Pick a token and you get an executable ticket: real Solana DEX quotes at five hundred, two thousand, ten thousand, twenty-five thousand, and fifty thousand dollars, via Jupiter. Not a mid-price gap — the actual buy cost and sell proceeds at each size, plus round-trip cost and usable depth: the largest size whose round trip stays inside your tolerance. Fragmented liquidity, quantified."
- Click: switch sizes if the UI has tabs; highlight best venue.

## 1:30 – 2:10  Wallet exit check
- Action: click "Wallet" in nav. Click "Try demo simulation". Point at the simulation banner, the portfolio summary, then switch 100% → 25% and show the requote. Scroll.
- Narration: "Paste any Solana address — SPL or Token-2022 — and Basis reads your holdings over RPC and simulates a twenty-five, fifty, and one hundred percent exit for each tokenized stock, showing what it clears against the share price, including slippage. This demo is a capped simulation — real positions from a public wallet, each capped at twenty-five hundred dollars — because that wallet's actual positions are whale-scale and mostly not executable at full size. The summary shows mid value, what actually clears in USDC, and the slippage between them."
- On screen: simulation banner, portfolio summary cards, 25/50/100% switch with progress states.

## 2:10 – 2:40  Share card + methodology + coverage
- Action: click a token's share icon → /share/[symbol]/10000. Then navigate to /methodology, scroll formulas. Then /coverage, scroll exclusions.
- Narration: "Every number carries a state and a grade with reasons. Formulas, thresholds, and limits are published on the methodology page, with hand-checked test vectors. The coverage page lists every excluded token and why. A share card makes any finding portable. No advice, no guarantees — a quote is a simulation at one instant."
- On screen: methodology formulas, coverage exclusions, share card.

## 2:40 – 3:00  Ending
- Action: return to home or radar. Let the page settle.
- Narration: "Basis does not tell you what to hold. It shows what your exposure really costs to exit, token by token, at your size, with the state and the grade attached. Built on CoinGecko data and Solana. Try it at the live link, clone the repo, run it with no keys."
- On screen: text overlay with live URL and repo URL.

## Evidence & compliance
- Every on-screen number traces to the committed snapshot or a live API response.
- No "buy", "sell", or "arbitrage" wording in narration or UI.
- Attribution "Data by CoinGecko API" visible on every data screen (AppShell footer) and README.
- Reference provider (Finnhub) credited on the share card and methodology.

## Recording checklist
- Clean browser, logged out, 1280x900, 30 fps.
- Pick a LIVE token before recording.
- Verify no dev indicator / Next.js badge in capture (use production build or devIndicators off).
- Test the final link logged out before submitting.