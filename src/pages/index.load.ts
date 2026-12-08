import { frameworks } from "../data/content.ts";
import { fetchMonthlyDownloads } from "../lib/npm.ts";

// Runs once at build: the daily rebuild keeps the numbers fresh. A failed fetch is null and the card hides it.
export async function load() {
  const entries = await Promise.all(
    frameworks.flatMap((f) => (f.spotlight ? [f, f.spotlight] : [f])).map(async (f) => [f.name, f.npm ? await fetchMonthlyDownloads(f.npm) : null] as const),
  );
  return { downloads: Object.fromEntries(entries) as Record<string, number | null> };
}
