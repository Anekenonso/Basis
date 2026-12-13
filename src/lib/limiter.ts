export class TokenBucketLimiter {
  private tokens: number;
  private lastRefillMs: number;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly maxTokens: number,
    private readonly refillPerSec: number
  ) {
    this.tokens = maxTokens;
    this.lastRefillMs = Date.now();
  }

  private refill() {
    const now = Date.now();
    const elapsedSec = (now - this.lastRefillMs) / 1000;
    this.tokens = Math.min(this.maxTokens, this.tokens + elapsedSec * this.refillPerSec);
    this.lastRefillMs = now;
  }

  async acquire(): Promise<void> {
    const run = this.queue.then(async () => {
      while (true) {
        this.refill();
        if (this.tokens >= 1) {
          this.tokens -= 1;
          return;
        }
        const waitMs = Math.ceil(((1 - this.tokens) / this.refillPerSec) * 1000);
        await new Promise((resolve) => setTimeout(resolve, Math.max(waitMs, 50)));
      }
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
}

// Conservative defaults well below Spike S1/S3/S4 observed limits:
// CoinGecko Analyst: 500 RPM (~8.3 RPS) -> 5 RPS
// Finnhub Free: 60 RPM (1 RPS) -> 0.9 RPS
// Jupiter Free: 60 RPM (1 RPS) -> 0.9 RPS sustained. Burst allowance is 10
// so one ticket ladder (5 sizes x buy+sell, quoted in parallel) is not
// serialised by the bucket; the refill rate still caps sustained use at
// ~54/min, and ticket responses are cached for 30s per mint.
export const cgLimiter = new TokenBucketLimiter(10, 5);
export const finnhubLimiter = new TokenBucketLimiter(5, 0.9);
export const jupiterLimiter = new TokenBucketLimiter(10, 0.9);
