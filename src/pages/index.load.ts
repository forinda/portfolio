import { chartSeries, fetchMonthlyDownloads, fetchMonthlySeries } from "../lib/npm.ts";
import { listProjects } from "../lib/projects.ts";

// Runs once at build: the daily rebuild keeps the numbers fresh. A failed fetch is null, and what needs it is left out.
// NPM_OFFLINE=1 makes every fetch fail, so check-dist can prove the page still builds without npm.
export async function load() {
  const fetchImpl: typeof fetch = process.env.NPM_OFFLINE
    ? async () => { throw new Error("NPM_OFFLINE") }
    : fetch;
  const projects = listProjects();
  const entries = await Promise.all(
    projects.map(async (p) => [p.slug, p.npm ? await fetchMonthlyDownloads(p.npm, fetchImpl) : null] as const),
  );
  return {
    projects,
    downloads: Object.fromEntries(entries) as Record<string, number | null>,
    series: chartSeries(await fetchMonthlySeries("clarusjs", fetchImpl)),
  };
}
