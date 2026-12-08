// Checks the built site in dist/client. Run after `pnpm build`: `pnpm check:dist`.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIST = join(import.meta.dirname, "..", "dist", "client");
const SITE = "https://forindadev.netlify.app";

export function read(path: string): string {
  const file = join(DIST, path);
  assert.ok(existsSync(file), `missing dist/client/${path}`);
  return readFileSync(file, "utf8");
}

// Task 1: skeleton
const home = read("index.html");
assert.match(home, /<meta name="generator" content="clarusjs">/);
assert.ok(read("sitemap.xml").includes(`${SITE}/`), "sitemap uses the site URL");
assert.ok(read("robots.txt").includes(`Sitemap: ${SITE}/sitemap.xml`), "robots points at the sitemap");

console.log("dist checks passed");
