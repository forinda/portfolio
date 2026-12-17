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

/**
 * Downloads per calendar month for the last 12 full months, oldest first, or null if npm can't say. One range request;
 * a month npm leaves out counts 0.
 */
export async function fetchMonthlySeries(
  pkg: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
  now = new Date(),
): Promise<number[] | null> {
  const month = (offset: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const months = Array.from({ length: 12 }, (_, i) => month(i - 12).toISOString().slice(0, 7));
  const end = new Date(month(0).getTime() - 864e5).toISOString().slice(0, 10);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`npm timed out after ${timeoutMs}ms`)), timeoutMs);
  try {
    const response = await fetchImpl(`https://api.npmjs.org/downloads/range/${months[0]}-01:${end}/${pkg}`, {
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const { downloads } = (await response.json()) as { downloads?: unknown };
    if (!Array.isArray(downloads)) return null;
    const totals = new Map(months.map((m) => [m, 0]));
    for (const d of downloads) {
      const key = typeof d?.day === "string" ? d.day.slice(0, 7) : "";
      if (totals.has(key) && typeof d.downloads === "number" && Number.isFinite(d.downloads)) totals.set(key, totals.get(key)! + d.downloads);
    }
    return months.map((m) => totals.get(m)!);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** A series for the chart: from the first month with downloads on, or null under three months (too short to show a trend). */
export function chartSeries(series: number[] | null): number[] | null {
  const first = series?.findIndex((n) => n > 0) ?? -1;
  return series && first >= 0 && series.length - first >= 3 ? series.slice(first) : null;
}

/** The sum of the known counts, or null when none is known (the stat is then left out, never shown as 0). */
export function sumDownloads(downloads: Record<string, number | null>): number | null {
  const known = Object.values(downloads).filter((n): n is number => n !== null);
  return known.length ? known.reduce((sum, n) => sum + n, 0) : null;
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** 6333 → "6.3k", 1250000 → "1.3M". */
export function formatCount(n: number): string {
  return compact.format(n).replace("K", "k");
}
