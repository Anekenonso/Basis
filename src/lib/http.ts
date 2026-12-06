export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  timeoutMs = 10000,
  maxTries = 4
): Promise<Response> {
  const backoffMs = [1000, 2000, 4000, 8000];
  let lastError: unknown;

  for (let attempt = 0; attempt < maxTries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);

      if (res.status === 429 && attempt < maxTries - 1) {
        const retryAfter = res.headers.get("retry-after");
        const waitMs = retryAfter && Number.isFinite(Number(retryAfter))
          ? Number(retryAfter) * 1000
          : backoffMs[attempt] ?? 4000;
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }

      if (res.status >= 500 && attempt < maxTries - 1) {
        await new Promise((r) => setTimeout(r, backoffMs[attempt] ?? 2000));
        continue;
      }

      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < maxTries - 1) {
        await new Promise((r) => setTimeout(r, backoffMs[attempt] ?? 2000));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Network request failed");
}
