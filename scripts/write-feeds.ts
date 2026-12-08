// After `vite build`: writes /articles/rss.xml and /llms.txt into the static site.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { listArticles } from "../src/lib/articles.ts";
import { llmsTxt, rssXml } from "../src/lib/feeds.ts";
import { SITE_URL } from "../src/lib/site.ts";

const out = join(import.meta.dirname, "..", "dist", "client");
const articles = listArticles();
mkdirSync(join(out, "articles"), { recursive: true });
writeFileSync(join(out, "articles", "rss.xml"), rssXml(articles, SITE_URL));
writeFileSync(join(out, "llms.txt"), llmsTxt(articles, SITE_URL));
console.log(`feeds: ${articles.length} articles → articles/rss.xml, llms.txt`);
