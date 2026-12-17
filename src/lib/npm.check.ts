import assert from "node:assert/strict";
import { fetchMonthlyDownloads, fetchMonthlySeries, formatCount, sumDownloads, chartSeries } from "./npm.ts";

function stub(response: unknown, seen: string[] = []): typeof fetch {
  return (async (url: string) => {
    seen.push(String(url));
    return response;
  }) as unknown as typeof fetch;
}

const seen: string[] = [];
assert.equal(await fetchMonthlyDownloads("clarusjs", stub({ ok: true, json: async () => ({ downloads: 6333 }) }, seen)), 6333);
assert.equal(seen[0], "https://api.npmjs.org/downloads/point/last-month/clarusjs");

await fetchMonthlyDownloads("@forinda/kickjs", stub({ ok: true, json: async () => ({ downloads: 1 }) }, seen));
assert.equal(seen[1], "https://api.npmjs.org/downloads/point/last-month/@forinda/kickjs");

// The build must never fail or show a wrong number when npm misbehaves.
assert.equal(await fetchMonthlyDownloads("x", stub({ ok: false, json: async () => ({}) })), null);
assert.equal(await fetchMonthlyDownloads("x", (async () => { throw new Error("offline"); }) as unknown as typeof fetch), null);
assert.equal(await fetchMonthlyDownloads("x", stub({ ok: true, json: async () => ({ downloads: "x" }) })), null);
assert.equal(await fetchMonthlyDownloads("x", stub({ ok: true, json: async () => { throw new SyntaxError("bad json"); } })), null);
const hang = ((_url: string, init?: RequestInit) =>
  new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)))) as unknown as typeof fetch;
assert.equal(await fetchMonthlyDownloads("x", hang, 50), null);

assert.equal(formatCount(6333), "6.3k");
assert.equal(formatCount(999), "999");
assert.equal(formatCount(12000), "12k");
assert.equal(formatCount(1_250_000), "1.3M");

// Downloads per month for the chart: the last 12 full months, oldest first.
const days = (from: string, n: number) =>
  Array.from({ length: n }, (_, i) => ({ day: new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10), downloads: 1 }));
const ranges: string[] = [];
const series = await fetchMonthlySeries("x", stub({ ok: true, json: async () => ({ downloads: days("2025-12-01", 366) }) }, ranges), 5000, new Date("2026-12-18T00:00:00Z"));
assert.equal(ranges[0], "https://api.npmjs.org/downloads/range/2025-12-01:2026-11-30/x");
assert.equal(series?.length, 12, "twelve full months");
assert.deepEqual(series?.slice(0, 2), [31, 31], "Dec 2025 and Jan 2026, oldest first");
assert.equal(series?.[11], 30, "Nov 2026 is the last full month");
assert.equal(await fetchMonthlySeries("x", stub({ ok: false, json: async () => ({}) })), null);
assert.equal(await fetchMonthlySeries("x", (async () => { throw new Error("offline"); }) as unknown as typeof fetch), null);
assert.equal(await fetchMonthlySeries("x", stub({ ok: true, json: async () => ({}) })), null, "no downloads list: null");

assert.equal(sumDownloads({ a: 8000, b: null, c: 3200 }), 11200);
assert.equal(sumDownloads({ a: null, b: null }), null, "nothing known: null, not 0");

assert.deepEqual(chartSeries([0, 0, 5, 0, 9, 12]), [5, 0, 9, 12], "months before the first download are dropped");
assert.equal(chartSeries([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8000]), null, "under three months: no chart");
assert.equal(chartSeries(null), null);

console.log("npm checks passed");
