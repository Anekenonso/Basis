export default function MethodologyPage() {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Methodology &amp; Limits</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Exact formulas, state rules, risk grades, and what Basis cannot see.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card p-5 space-y-3 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">1. Basis &amp; Execution Formulas</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Raw mid gap:</strong> <code className="font-mono text-muted-foreground">rawBasisBps = (p_mid / (p_ref * unit_multiplier) - 1) * 10000</code>. The reference is adjusted by the audited Token-2022 scaled-UI multiplier (dividends/splits), so a token tracking 2.009 shares is compared against 2.009 shares. Shown as a gap, never as a guaranteed profit.
          </li>
          <li>
            <strong>Buy cost at size N:</strong> Spend N USDC, receive <code className="font-mono">q_buy</code> tokens via Jupiter. <code className="font-mono text-muted-foreground">buyCostBps(N) = ((N / q_buy) / (p_ref * unit_multiplier) - 1) * 10000</code>.
          </li>
          <li>
            <strong>Sell proceeds at size N:</strong> Sell <code className="font-mono">q_sell = N / p_mid</code> tokens, receive <code className="font-mono">U_sell</code> USDC. <code className="font-mono text-muted-foreground">sellProceedsBps(N) = ((U_sell / q_sell) / (p_ref * unit_multiplier) - 1) * 10000</code>.
          </li>
          <li>
            <strong>Round-trip cost:</strong> <code className="font-mono text-muted-foreground">roundTripBps(N) = (p_buy / p_sell - 1) * 10000</code> (independent of <code className="font-mono">p_ref</code>).
          </li>
          <li>
            <strong>Usable depth (tolerance T):</strong> Largest notional in &#123;$500, $2,000, $10,000, $25,000, $50,000&#125; where every step up to N has <code className="font-mono">roundTripBps &lt;= T</code> (default T = 100 bps). Stops at the first failure.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-3 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">2. Market States &amp; Quarantine</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>LIVE:</strong> Regular US session (09:30–16:00 ET via <code className="font-mono">America/New_York</code>), quote &amp; token age &lt;= 120s, verified units (multiplier-adjusted), and <code className="font-mono">|rawBasisBps| &lt;= 500</code>.</li>
          <li><strong>INDICATIVE:</strong> Market closed, weekend, holiday, pre-market, or post-market. Compared against last regular close; never mixed into LIVE rankings.</li>
          <li><strong>STALE:</strong> Regular session but reference or token data age &gt; 120s or missing.</li>
          <li><strong>EXCLUDED:</strong> Unverified unit/corporate-action multiplier (e.g. Token-2022 <code className="font-mono">scaledUiAmountConfig</code> outlier) or <code className="font-mono">|rawBasisBps| &gt; 500</code> in any session (outlier quarantine applies off-hours too).</li>
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-3 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">3. Risk Grades &amp; Unusual-Gap Z-Score</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Grade A:</strong> LIVE, verified 1:1 units (multiplier within 0.1% of 1), <code className="font-mono">roundTripBps &lt;= 50</code>.</li>
          <li><strong>Grade B:</strong> LIVE, verified or adjusted units, <code className="font-mono">roundTripBps &lt;= 150</code>.</li>
          <li><strong>Grade C:</strong> INDICATIVE with valid quote, or LIVE with <code className="font-mono">roundTripBps &gt; 150</code>.</li>
          <li><strong>Grade X:</strong> EXCLUDED, STALE, or quoted and no aggregator route.</li>
          <li><strong>Grade —:</strong> Not quoted at the $10K reference size (collector quotes the largest-reserve tokens first); executability unknown, not a failure.</li>
          <li><strong>Unusual-gap z-score:</strong> <code className="font-mono">z = (x - mean) / sd</code> over LIVE tape rows when <code className="font-mono">n &gt;= 30</code>; below that the z-score is hidden rather than shown as a guess.</li>
        </ul>
      </section>

      <section className="rounded-xl border border-primary/30 bg-primary/5 p-5 space-y-3 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-primary">4. What We Cannot See</h2>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>A quote is a simulation at one instant, not a guarantee of fill.</li>
          <li>Solana network/priority fees and any issuer mint or redeem fees are excluded.</li>
          <li>Basis compares token prices with a quoted share price; the share itself cannot be traded here.</li>
          <li>Tokens trade around the clock; the US equity reference does not. Outside the regular session numbers are INDICATIVE.</li>
          <li>Unit and corporate-action handling relies on issuer documentation; tokens that cannot be verified are excluded and listed on Coverage.</li>
          <li>The aggregator covers the venues it integrates; others are not considered.</li>
          <li>CoinGecko onchain data may not index every pool.</li>
          <li>Scheduled GitHub Actions collector runs can be delayed by several minutes. Not financial advice.</li>
        </ol>
      </section>
    </div>
  );
}
