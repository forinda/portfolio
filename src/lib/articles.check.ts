import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listArticles } from "./articles.ts";

const dir = mkdtempSync(join(tmpdir(), "articles-"));
const write = (name: string, frontmatter: string) =>
  writeFileSync(join(dir, name), `---\n${frontmatter}\n---\n\n# Body\n`);

try {
  write("older-post.md", "title: Older\nsummary: First.\npublished: 2026-09-15\ntags: [kickjs]");
  write("newer-post.md", 'title: "Newer: with a colon"\nsummary: Second.\npublished: 2026-09-17');
  write("secret-draft.md", "title: Draft\nsummary: Not yet.\npublished: 2026-09-20\ndraft: true");
  writeFileSync(join(dir, "index.tscl"), "<h1>not an article</h1>");

  const articles = listArticles(dir);
  assert.deepEqual(articles.map((a) => a.slug), ["newer-post", "older-post"], "newest first, drafts left out");
  assert.equal(articles[0].title, "Newer: with a colon");
  assert.deepEqual(articles[1].tags, ["kickjs"]);

  write("broken.md", "title: Broken\npublished: 2026-09-15");
  assert.throws(() => listArticles(dir), /broken\.md: "summary" is required/);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// The real articles parse (listArticles throws on bad frontmatter), and there is at least one.
assert.ok(listArticles().length > 0);

console.log("articles checks passed");
