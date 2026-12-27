// Checks the built site in dist/client. Run after `pnpm build`: `pnpm check:dist`.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readdirSync } from "node:fs";
import { listArticles } from "../src/lib/articles.ts";
import { listProjects } from "../src/lib/projects.ts";
import { SITE_URL } from "../src/lib/site.ts";
import { kickPackages } from "../src/data/content.ts";

const DIST = join(import.meta.dirname, "..", "dist", "client");
const SITE = SITE_URL;
// The published articles (drafts left out), read from src/pages/articles: adding a post needs no change here.
const PUBLISHED = listArticles().map((article) => article.slug);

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
// Both icons and labels are in the HTML; CSS shows the one for the current theme, so it's right before any script runs.
for (const [cls, label] of [["theme-dark-only", "Switch to light theme"], ["theme-light-only", "Switch to dark theme"]]) {
  assert.match(home, new RegExp(`<span class="${cls} sr-only">${label}</span>`), `theme toggle label: ${label}`);
  assert.match(home, new RegExp(`<svg [^>]*class="${cls} `), `theme toggle icon: ${cls}`);
}
assert.match(home, /localStorage\.getItem\("theme"\)/, "theme applied before first paint");
assert.ok(text(home).includes("Built with clarusjs"), "footer credits clarusjs");
// Without JavaScript: small screens still get the nav links, and the OS dark setting still applies.
const noscript = home.match(/<noscript>([\s\S]*?)<\/noscript>/g)?.join("") ?? "";
for (const href of ["/#work", "/articles", "/#about", "/#experience", "/#contact"]) {
  assert.ok(noscript.includes(`href="${href}"`), `no-JS nav links to ${href}`);
}
assert.match(home, /classList\.add\("light"\)/, "a stored light choice beats the OS dark setting");
// Fonts are self-hosted: no third-party font requests, and the first-paint fonts are preloaded.
assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(home), "no Google Fonts requests");
const preloads = [...home.matchAll(/<link rel="preload" href="(\/fonts\/[^"]+\.woff2)" as="font" type="font\/woff2" crossorigin>/g)].map((m) => m[1]);
assert.ok(preloads.length >= 2, "body and heading fonts preloaded");
for (const font of preloads) assert.ok(existsSync(join(DIST, font)), `preloaded font exists: ${font}`);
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

// Task 5: homepage, framework-first
{
  const t = text(home);
  const order = [
    "Kenyan software engineer, making tools other developers build on.",
    "See the frameworks",
    "public repositories",
    "clarusjs", "KickJS", "kick/db", "z-ui",
    "swala", "kzig", "kick-rs", "clarusjs-vscode", "kickjs-zed",
    "formercial", "fordb", "fcms",
    "learn-zig-with-forinda", "framework-patterns-js",
    "About", "Experience", "Client work", "Education", "Contact",
  ];
  let at = 0;
  for (const piece of order) {
    const found = t.indexOf(piece, at);
    assert.ok(found >= 0, `homepage shows "${piece}" after the previous section`);
    at = found + piece.length;
  }
  assert.ok(!t.includes("This site is built with clarusjs ↗"), "the old badge is gone");
  assert.ok(home.includes("ships no JavaScript"), "the hero's code panel says what it ships");
  assert.ok(!/&amp;lt;|&#x26;lt;/.test(home), "code samples are escaped once, not twice");
  assert.match(home, /class="[^"]*graticule/, "the hero sits on the graticule");
  const stats = home.slice(home.indexOf('class="stats'), home.indexOf("</dl>", home.indexOf('class="stats')));
  assert.ok(text(stats).includes("2019") && text(stats).includes("210"), "stats row");
  assert.ok(text(stats).includes(`${22}`), "KickJS package count");
  const work = home.slice(home.indexOf('id="work"'), home.indexOf("</section>", home.indexOf('id="work"')));
  const projects = listProjects();
  assert.equal((work.match(/class="tile project-card/g) ?? []).length, 4, "four project cards");
  for (const p of projects) {
    assert.match(work, new RegExp(`id="${p.slug}"[^>]*class="tile project-card`), `${p.slug} card`);
    assert.equal(work.includes(`href="/work/${p.slug}"`), !p.draft, `${p.slug}: linked exactly when published`);
  }
  const zui = work.slice(work.indexOf('id="z-ui"'), work.indexOf("</article>", work.indexOf('id="z-ui"')));
  assert.ok(text(zui).includes("Early") && !text(zui).includes("downloads"), "z-ui: Early, no count");
  assert.ok(!/NaN|undefined|null npm|null downloads/.test(text(home.replace(/<pre[\s\S]*?<\/pre>/g, ""))), "no broken values on the page (code samples aside)");
  if (process.env.NPM_OFFLINE) {
    assert.ok(!home.includes('class="downloads-chart'), "offline: no chart");
    assert.ok(!t.includes("npm downloads a month"), "offline: no downloads stat");
    assert.ok(!t.includes("downloads/month"), "offline: no counts on the cards");
  } else if (home.includes('class="downloads-chart')) {
    // npm can rate-limit a build (Cloudflare 1015 with a 200): then the chart is left out, which is right.
    const chart = home.slice(home.indexOf('class="downloads-chart'), home.indexOf("</div>", home.indexOf('class="downloads-chart')));
    const bars = (chart.match(/<i /g) ?? []).length;
    assert.ok(bars >= 3 && bars <= 12, "the chart has three to twelve months");
  }
  for (const id of ["work", "about", "experience", "contact"]) assert.ok(home.includes(`id="${id}"`), `section #${id}`);
  assert.match(home, /<meta name="description" content="[^"]*clarusjs[^"]*"/, "home description names clarusjs");
  assert.ok(home.includes('"@type":"Person"'), "Person JSON-LD");
  assert.ok(!t.includes("RTC SDK"), "RTC SDK is gone");
  // Task 4: each section has its own shape, not a grid of cards.
  const section = (id: string) => { const s = home.indexOf(`id="${id}"`); assert.ok(s >= 0, `#${id}`); return home.slice(s, home.indexOf("</section>", s)); };
  assert.match(section("work"), /class="project-lists[" ]/, "project groups are divided lists");
  assert.equal((section("work").match(/class="tile /g) ?? []).length, 4, "only the four project cards are tiles in #work");
  for (const name of ["swala", "fordb", "framework-patterns-js"]) assert.ok(text(section("work")).includes(name), `${name} listed`);
  assert.match(section("about"), /class="skills-panel[" ]/, "skills on the dark panel");
  assert.match(section("experience"), /<ol class="timeline[" ]/, "experience is a timeline");
  assert.equal((section("experience").match(/class="tile /g) ?? []).length, 0, "no cards in experience");
  assert.match(text(section("experience")), /Client work/, "client work sits under experience");
  assert.ok(home.includes('id="client-work"'), "#client-work keeps its id");
  assert.ok(text(section("education")).includes("4 certifications"), "education is one line");
  assert.ok(section("contact").includes("Building something on these tools?"), "contact call to action");
  assert.match(section("contact"), /class="[^"]*graticule/, "contact sits on the graticule");
  const homeCss = readdirSync(join(DIST, "assets", "css", "src", "styles")).map((f) => read(`assets/css/src/styles/${f}`)).join("");
  assert.match(homeCss, /--panel-dark:/, "the dark panel has its own token (light and dark values)");
  assert.ok(homeCss.includes("body:before") || homeCss.includes("body::before"), "the star field is still there");
  assert.match(homeCss, /@keyframes twinkle/, "the stars still twinkle");
}

// Task 6: articles
{
  const SLUGS = PUBLISHED;
  const page = (slug: string) =>
    existsSync(join(DIST, "articles", slug, "index.html")) ? read(`articles/${slug}/index.html`) : read(`articles/${slug}.html`);
  const index = text(read("articles/index.html"));
  for (const slug of SLUGS) {
    const html = page(slug);
    const title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];
    assert.ok(title && index.includes(text(title).trim()), `/articles lists ${slug}`);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}/articles/${slug}">`), `${slug} canonical`);
    assert.ok(html.includes('"@type":"BlogPosting"'), `${slug} BlogPosting JSON-LD`);
    assert.match(text(html), /Published \d{1,2} \w+ 2026/, `${slug} shows its date`);
    assert.ok(html.includes("Share this article"), `${slug} share links`);
    assert.ok(!html.includes("noindex"), `${slug} is indexable`);
  }
  const first = page("building-kickjs-for-the-world");
  assert.ok(first.includes('aria-label="Contents"'), "table of contents");
  assert.ok(first.includes("copy-button"), "code blocks get a copy button");
  // Inbound #anchors keep working: every heading id the old React site had (legacy-anchors.json, taken from the
  // live site before the switch) still exists, as a heading id or a legacy anchor.
  const legacy: Record<string, string[]> = JSON.parse(readFileSync(join(import.meta.dirname, "legacy-anchors.json"), "utf8"));
  for (const slug of Object.keys(legacy)) assert.ok(SLUGS.includes(slug), `${slug} (on the old site) is still published`);
  for (const [slug, ids] of Object.entries(legacy)) {
    const html = page(slug);
    for (const id of ids) assert.ok(html.includes(`id="${id}"`), `${slug}#${id} still resolves`);
  }
  const css = readdirSync(join(DIST, "assets", "css", "src", "styles")).map((f) => read(`assets/css/src/styles/${f}`)).join("");
  const faces = [...css.matchAll(/@font-face\s*{[^}]*}/g)].map((m) => m[0]);
  for (const family of ["Newsreader", "IBM Plex Sans", "IBM Plex Mono"]) {
    assert.ok(faces.some((f) => f.includes(family)), `@font-face for ${family}`);
  }
  for (const url of css.matchAll(/url\(["']?(\/fonts\/[^"')]+)["']?\)/g)) assert.ok(existsSync(join(DIST, url[1])), `font file ${url[1]}`);
  assert.ok(faces.every((f) => f.includes("font-display:swap") || f.includes("font-display: swap")), "fonts swap in");
  assert.match(css, /prefers-color-scheme:\s*dark\)\s*{\s*:root:not\(\.light\)\s*{[^}]*--paper/, "OS dark mode works without JS");
  assert.match(css, /body:has\(\[aria-label="?Analytics(\\)? consent"?\]\) \.back-to-top\s*{[^}]*visibility:\s*hidden/, "back-to-top steps aside while the consent banner shows");
  assert.match(css, /:root:not\(\.dark\) \.theme-dark-only[^{]*{\s*display:\s*none/, "light theme hides the dark-only toggle parts");
  assert.match(css, /prefers-color-scheme:\s*dark\)\s*{[\s\S]*?:root:not\(\.light\) \.theme-light-only[^{]*{\s*display:\s*none/, "OS dark shows the dark-only toggle parts");
  // Star field: CSS only, still when the visitor asks for reduced motion.
  assert.match(css, /body:before{[^}]*radial-gradient|body::before\s*{[^}]*radial-gradient/, "star field behind the page");
  assert.match(css, /@keyframes twinkle/, "stars twinkle");
  assert.match(css, /prefers-reduced-motion:\s*reduce\)\s*{[\s\S]*?body:(:)?before,\s*body:(:)?after\s*{[^}]*animation:\s*none/, "no twinkle with reduced motion");
  assert.match(css, /\.prose{[^}]*overflow-wrap:\s*anywhere|\.prose\s*{[^}]*overflow-wrap:\s*anywhere/, "long words and URLs in articles wrap on phones");
  // Tiles: a mesh revealed in a circle that follows the pointer (position from a tiny inline script, no island).
  assert.match(css, /\.tile:(:)?before{[^}]*mask-image:[^}]*radial-gradient\([^)]*var\(--mx/, "tile mesh follows the pointer");
  assert.match(home, /closest\("\.tile"\)[\s\S]*setProperty\("--mx"/, "pointer position script");
  assert.match(css, /button svg\s*{[^}]*pointer-events:\s*none/, "icons in buttons don't swallow the first click");
  assert.ok(text(home).includes("Writing"), "homepage Writing section");
  assert.ok(home.includes('href="/articles/'), "homepage links latest articles");
}

// Project pages: src/pages/work/*.md, drafts until Felix rewrites their stories.
{
  const projects = listProjects();
  assert.deepEqual(projects.map((p) => p.slug), ["clarusjs", "kickjs", "kick-db", "z-ui"]);
  const sitemap = read("sitemap.xml");
  const rss = read("articles/rss.xml");
  for (const p of projects) {
    const html = existsSync(join(DIST, "work", p.slug, "index.html")) ? read(`work/${p.slug}/index.html`) : read(`work/${p.slug}.html`);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}/work/${p.slug}">`), `${p.slug} canonical`);
    assert.ok(html.includes('"@type":"SoftwareSourceCode"'), `${p.slug} JSON-LD`);
    assert.ok(text(html).includes("The story"), `${p.slug} has its story section`);
    assert.ok(!rss.includes(`/work/${p.slug}`), `${p.slug} is not in the RSS`);
    assert.equal(html.includes('content="noindex"'), p.draft, `${p.slug}: noindex exactly when a draft`);
    assert.equal(sitemap.includes(`/work/${p.slug}`), !p.draft, `${p.slug}: in the sitemap exactly when published`);
    for (const other of projects.filter((o) => o !== p)) assert.equal(html.includes(`href="/work/${other.slug}"`), !other.draft || p.draft, `${p.slug} links ${other.slug} unless a published page would link a draft`);
  }
  assert.ok(!read("articles/index.html").includes("/work/"), "articles list has no project pages");
}

// Task 7: feeds, and absolute URLs everywhere
{
  const rss = read("articles/rss.xml");
  const items = [...rss.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1]).slice(1);
  assert.deepEqual(
    items.map((url) => url.slice(`${SITE}/articles/`.length)).sort(),
    [...PUBLISHED].sort(),
    "RSS lists every published article, and nothing else",
  );
  for (const url of items) {
    assert.ok(url.startsWith(`${SITE}/articles/`), `RSS link is absolute: ${url}`);
    const slug = url.slice(`${SITE}/articles/`.length);
    assert.ok(!read(`articles/${slug}/index.html`).includes('content="noindex"'), `RSS has no drafts: ${slug}`);
  }
  assert.ok(read("articles/index.html").includes('<link rel="alternate" type="application/rss+xml" title="Felix Orinda: Articles" href="/articles/rss.xml">'), "articles page advertises the feed");
  assert.ok(home.includes('<meta name="author" content="Felix Orinda">'), "author meta");
  assert.match(home, /<meta name="keywords" content="[^"]*clarusjs[^"]*">/, "home keywords");
  const llms = read("llms.txt");
  assert.ok(llms.includes("## Frameworks") && llms.includes(`${SITE}/articles/`), "llms.txt lists frameworks and articles");
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? files(join(dir, e.name)) : /\.(html|xml|txt)$/.test(e.name) ? [join(dir, e.name)] : [],
    );
  // URLs the site itself emits (links, canonical, cards, feeds) are absolute; articles may mention localhost in code.
  for (const file of files(DIST)) {
    const body = readFileSync(file, "utf8");
    const bad = file.endsWith(".html") ? /(?:href|src|content)="[^"]*localhost/.test(body) : body.includes("localhost");
    assert.ok(!bad, `no localhost URL in ${file}`);
  }
}

// Social cards and sitemap dates (parity with the old app/utils/seo.ts and sitemap)
{
  for (const html of [home, read("articles/kickjs-cron-jobs/index.html")]) {
    assert.ok(html.includes('<meta property="og:locale" content="en_US">'), "og:locale");
    assert.ok(html.includes('<meta property="og:image:width" content="1200">'), "og:image:width");
    assert.ok(html.includes('<meta property="og:image:height" content="630">'), "og:image:height");
    const og = (p: string) => html.match(new RegExp(`<meta property="${p}" content="([^"]*)">`))?.[1];
    const tw = (n: string) => html.match(new RegExp(`<meta name="${n}" content="([^"]*)">`))?.[1];
    assert.ok(og("og:title") && tw("twitter:title") === og("og:title"), "twitter:title matches og:title");
    assert.ok(og("og:description") && tw("twitter:description") === og("og:description"), "twitter:description matches og:description");
  }
  // Each article's sitemap date is its own updated ?? published date, not the build or git date.
  const sitemap = read("sitemap.xml");
  const lastmod = (slug: string) => sitemap.match(new RegExp(`/articles/${slug}</loc><lastmod>([^<]+)</lastmod>`))?.[1];
  for (const file of readdirSync(join(import.meta.dirname, "..", "src", "pages", "articles")).filter((f) => f.endsWith(".md"))) {
    const fm = readFileSync(join(import.meta.dirname, "..", "src", "pages", "articles", file), "utf8").split("---")[1];
    const date = (fm.match(/^updated:\s*(\S+)/m) ?? fm.match(/^published:\s*(\S+)/m))?.[1];
    assert.equal(lastmod(file.slice(0, -3)), date, `sitemap lastmod for ${file}`);
  }
}

// Netlify answers /x from x.html but redirects /x to /x/ when there's only x/index.html; canonical, sitemap and RSS
// use /x, so every page also exists as x.html (scripts/flat-pages.ts).
{
  const pages = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pages(join(dir, e.name)) : e.name === "index.html" ? [dir] : []));
  for (const dir of pages(DIST).filter((d) => d !== DIST)) {
    assert.ok(existsSync(`${dir}.html`), `${dir.slice(DIST.length)}.html exists`);
    assert.equal(readFileSync(`${dir}.html`, "utf8"), readFileSync(join(dir, "index.html"), "utf8"), `${dir.slice(DIST.length)}.html matches its index.html`);
  }
}

// The project pages carry the reference: KickJS's 22 packages (equal to the homepage stat), kick/db's code and docs,
// clarusjs's 9 add-ons; every code sample highlighted at build, the hero's too.
{
  const home = read("index.html");
  const page = (slug: string) => (existsSync(join(DIST, "work", slug, "index.html")) ? read(`work/${slug}/index.html`) : read(`work/${slug}.html`));
  // Markdown writes "@" as &#64;.
  const at = (html: string) => html.replace(/&#64;/g, "@");
  const kick = at(page("kickjs")), db = at(page("kick-db")), clarus = at(page("clarusjs"));
  const names = new Set(kick.match(/@forinda\/kickjs[a-z-]*/g));
  assert.equal(names.size, kickPackages, "KickJS page names every package, as many as the homepage stat says");
  assert.ok(text(home).includes("grew into 22 packages") && kickPackages === 22, "KickJS package count is 22");
  assert.ok(!home.includes("17 packages"), "no stale package count");
  assert.ok(db.includes("createDbClient") && db.includes("https://kickjs.app/guide/database"), "kick/db page has code and docs");
  assert.equal(new Set(clarus.match(/@clarusjs\/[a-z-]+/g)).size, 9, "clarusjs page names its 9 packages");
  for (const [id, html] of [["clarusjs", clarus], ["kickjs", kick], ["kick-db", db], ["home", home]]) {
    assert.match(html, /<pre[^>]*class="[^"]*shiki[\s\S]*?--shiki-dark:/, `${id} code sample is highlighted`);
  }
  assert.ok(text(clarus).replace(/&#123;/g, "{").replace(/&#125;/g, "}").includes("Clicked {{ count }} times"), "clarusjs sample shows its template braces as text");
  assert.ok(text(clarus).includes("defProps"), "clarusjs sample uses the current script form");
  const css = readdirSync(join(DIST, "assets", "css", "src", "styles")).map((f) => read(`assets/css/src/styles/${f}`)).join("");
  assert.match(css, /(^|[},])pre code span{color:var\(--shiki-light\)/, "Shiki colours apply to every code block");
}

// The logo: F for future, O for vision (B, "ghost grid"). The large mark has the thirds grid; the small one (favicon,
// header) drops it. The favicon carries its own dark colours.
{
  const home = read("index.html");
  assert.ok(home.includes('<link rel="icon" href="/favicon.svg" type="image/svg+xml">'), "SVG favicon linked");
  assert.ok(home.includes('<link rel="icon" href="/favicon.ico" sizes="32x32">'), "ICO fallback linked");
  assert.ok(home.includes('<link rel="apple-touch-icon" href="/apple-touch-icon.png">'), "apple touch icon linked");
  const favicon = read("favicon.svg");
  assert.match(favicon, /prefers-color-scheme:\s*dark/, "favicon has dark colours");
  assert.ok(!favicon.includes('opacity=".28"'), "favicon has no grid");
  assert.ok(read("logo.svg").includes('opacity=".28"'), "large logo keeps the thirds grid");
  assert.ok(existsSync(join(DIST, "apple-touch-icon.png")), "apple-touch-icon.png exists");
  const header = home.slice(home.indexOf('<header id="top"'), home.indexOf("</header>"));
  assert.match(header, /<a href="\/"[^>]*>\s*<svg [^>]*class="site-mark/, "header shows the mark before the name");
}

// GitHub Pages: the custom domain, and no headers file it would ignore.
assert.equal(read("CNAME").trim(), "forinda.org", "CNAME names forinda.org");
assert.ok(!existsSync(join(DIST, "_headers")), "no _headers: GitHub Pages ignores it");
assert.match(home, /<meta name="referrer" content="strict-origin-when-cross-origin"/, "referrer policy as a meta tag");

// Task 8: not-found page (GitHub Pages serves 404.html for unknown paths)
assert.ok(text(read("404.html")).includes("Page not found"), "404 page");

console.log("dist checks passed");
