import assert from "node:assert/strict";
import { fetchMonthlyDownloads, formatCount } from "./npm.ts";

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

console.log("npm checks passed");
