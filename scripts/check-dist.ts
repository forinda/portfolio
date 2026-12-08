// Checks the built site in dist/client. Run after `pnpm build`: `pnpm check:dist`.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIST = join(import.meta.dirname, "..", "dist", "client");
const SITE = "https://forindadev.netlify.app";

/** Visible text, tags removed and whitespace collapsed. */
export function text(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
}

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

// Task 4: layout, theme, analytics
for (const href of ["/#work", "/articles", "/#about", "/#experience", "/#contact"]) {
  assert.ok(home.includes(`href="${href}"`), `nav links to ${href}`);
}
assert.match(home, /<nav[^>]*aria-label="Primary"/);
assert.match(home, /aria-label="Switch to (dark|light) theme"/, "theme toggle");
assert.match(home, /localStorage\.getItem\("theme"\)/, "theme applied before first paint");
assert.ok(text(home).includes("Built with clarusjs"), "footer credits clarusjs");
assert.ok(home.includes("fonts.googleapis.com"), "site fonts load");
assert.match(home, /<link rel="stylesheet"[^>]*\.css/, "site stylesheet linked");
const gtagId = process.env.VITE_GTAG_ID;
if (gtagId) {
  assert.ok(home.includes('gtag("consent","default"'), "consent defaults set");
  assert.ok(home.includes(gtagId), "measurement id present");
  assert.ok(home.includes("Analytics preferences"), "footer reopens the banner");
} else {
  assert.ok(!home.includes("gtag("), "no analytics without an id");
  assert.ok(!home.includes("Analytics consent"), "no banner without an id");
}

console.log("dist checks passed");
