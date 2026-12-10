# Basis — 3-Minute Demo Video Script (Hackathon Submission)

Target: Trading & Financial Markets track, Long Tail (CoinGecko API x Superteam). Length ≤ 3:00. Recorded during a US session (Fri 11 Dec or Mon 14 Dec, 14:30–21:00 UTC). Public link, tested logged out. Tone: calm, precise, no buy/sell/arbitrage wording.

One question drives the whole video: "What does your on-chain exposure really cost to exit?"

## 0:00 – 0:15  Opening (problem + user)
- Screen: home page (hero + five capabilities + FAQ).
- Narration: "Tokenized stocks trade on Solana around the clock, but the share they track does not. If you hold one, you cannot tell from the mid-price what it actually costs to get out at your size, whether the token still tracks the share, or what your wallet would clear. Basis answers one question: what does your on-chain exposure really cost to exit?"
- On screen: highlight the tagline and the five capability bullets.

## 0:15 – 0:50  Radar (CoinGecko data at work)
- Screen: /radar, LIVE state, scroll the table.
- Narration: "The radar scores a curated universe of tokenized stocks. Every figure comes from CoinGecko — token info, the RWA universe, onchain token data. Each row shows a basis in basis points, a grade A to X, and a state: LIVE, INDICATIVE, STALE, or EXCLUDED. LIVE means the US market is open and both prices are fresh. Tokens that fail unit checks are quarantined with a visible reason, never shown as a fake edge. Eighty-eight verified, sixteen excluded on the coverage page."
- On screen: point at basis bps, grade, state pill, and one quarantined row.

## 0:50 – 1:30  Executable ticket (Usefulness + Solana)
- Screen: /ticket/[mint] for a live token; show the 5-size Jupiter ladder.
- Narration: "Pick a token and you get an executable ticket: real Solana DEX quotes at five hundred, two thousand, ten thousand, twenty-five thousand, and fifty thousand dollars, via Jupiter. Not a mid-price gap — the actual buy cost and sell proceeds at each size, plus round-trip cost and usable depth: the largest size whose round trip stays inside your tolerance. Fragmented liquidity, quantified."
- On screen: scroll the ladder table; highlight usable depth and the best venue.

## 1:30 – 2:10  Wallet exit check (Solana integration)
- Screen: /wallet, paste the demo wallet, run the check.
- Narration: "Paste any Solana address — SPL or Token-2022. Basis reads your holdings over RPC and simulates a twenty-five, fifty, and one hundred percent exit for each tokenized stock, showing what it clears against the share price, including slippage. Mint-based identity, no wallet connection required to view the radar."
- On screen: demo wallet result table at 25/50/100%.

## 2:10 – 2:40  Share card + methodology + coverage (Design & demo, Trading lens)
- Screen: /share/[symbol]/10000 (opengraph card), then /methodology, then /coverage.
- Narration: "Every number carries a state and a grade with reasons. Formulas, thresholds, and limits are published on the methodology page, with hand-checked test vectors. The coverage page lists every excluded token and why. A share card makes any finding portable. No advice, no guarantees — a quote is a simulation at one instant."
- On screen: show methodology formulas briefly, coverage exclusions table, share card.

## 2:40 – 3:00  Ending (takeaway + CTA + what's next)
- Screen: home page or radar.
- Narration: "Basis does not tell you what to hold. It shows what your exposure really costs to exit, token by token, at your size, with the state and the grade attached. Built on CoinGecko data and Solana. Try it at the live link, clone the repo, run it with no keys."
- On screen: live URL + repo URL text overlay.

## Evidence & compliance notes
- Every on-screen number traces to the committed snapshot or a live API response (README "How CoinGecko API is used", Coverage page).
- No "buy", "sell", or "arbitrage" wording in narration or UI.
- Attribution "Data by CoinGecko API" visible on every data screen (AppShell footer) and README.
- Reference provider (Finnhub) credited on the share card and methodology.
- Screenshots/GIF captured from a live local run; final video recorded during a US session.

## Materials needed to record
- Live URL (https://basis-beryl.vercel.app/) tested logged out.
- Demo wallet address (9U76mo3WuP28s4kYJ9CMH1CiQh6Ph3r5Zg5awZM5vMQd).
- A token mint that is LIVE during the session (check /radar).
- Screen recorder (OBS or browser capture) at 1280x900, 30 fps.
- Quiet audio; captions optional but recommended.