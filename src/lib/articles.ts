import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { parseFrontmatter, type ArticleMeta } from "./frontmatter.ts";

// From the project root: this module is bundled into dist/server, so its own location says nothing.
const ARTICLES = join(process.cwd(), "src", "pages", "articles");

/** Published articles, newest first: read from the Markdown pages' frontmatter at build. */
export function listArticles(dir = ARTICLES): ArticleMeta[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const source = readFileSync(join(dir, name), "utf8");
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
      return parseFrontmatter(name.slice(0, -".md".length), frontmatter === undefined ? null : parse(frontmatter));
    })
    .filter((article) => !article.draft)
    .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));
}
