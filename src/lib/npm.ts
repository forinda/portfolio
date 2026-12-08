/** Downloads in the last month from npm, or null if npm can't say: the build must never fail on it. */
export async function fetchMonthlyDownloads(
  pkg: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<number | null> {
  // A plain timer, not AbortSignal.timeout(): that one is unref'd and lets Node exit mid-request.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`npm timed out after ${timeoutMs}ms`)), timeoutMs);
  try {
    const response = await fetchImpl(`https://api.npmjs.org/downloads/point/last-month/${pkg}`, {
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const { downloads } = (await response.json()) as { downloads?: unknown };
    return typeof downloads === "number" && Number.isFinite(downloads) ? downloads : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** 6333 → "6.3k", 1250000 → "1.3M". */
export function formatCount(n: number): string {
  return compact.format(n).replace("K", "k");
}
