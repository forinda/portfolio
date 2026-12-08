// After the build: copy every page's x/index.html to x.html. Netlify serves /x from x.html with a 200, but redirects
// /x to /x/ when only x/index.html exists, and the site's canonical links, sitemap and RSS all use /x. /x/ still works.
// ponytail: copies, not moves; drop this once the clarusjs Netlify adapter serves pages without the trailing slash.
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DIST = join(import.meta.dirname, "..", "dist", "client");

function walk(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const sub = join(dir, entry.name);
    if (existsSync(join(sub, "index.html")) && !existsSync(`${sub}.html`)) copyFileSync(join(sub, "index.html"), `${sub}.html`);
    walk(sub);
  }
}

walk(DIST);
