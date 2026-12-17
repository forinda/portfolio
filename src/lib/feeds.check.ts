import assert from "node:assert/strict";
import type { ArticleMeta } from "./frontmatter.ts";
import { llmsTxt, rssXml } from "./feeds.ts";

const origin = "https://example.test";
const articles: ArticleMeta[] = [
  { slug: "newer", title: "Newer & better", summary: "Second <one>.", published: "2026-09-17", tags: ["kickjs", "nodejs"], draft: false },
  { slug: "older", title: "Older", summary: "First.", published: "2026-09-15", tags: [], draft: false },
];

assert.equal(
  rssXml(articles, origin),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Felix Orinda: Articles</title>
    <link>https://example.test/articles</link>
    <description>Notes on building frameworks and developer tools, open source for developers anywhere.</description>
    <language>en</language>
    <atom:link href="https://example.test/articles/rss.xml" rel="self" type="application/rss+xml" />
    <item>
      <title>Newer &amp; better</title>
      <link>https://example.test/articles/newer</link>
      <guid isPermaLink="true">https://example.test/articles/newer</guid>
      <pubDate>Thu, 17 Sep 2026 00:00:00 GMT</pubDate>
      <description>Second &lt;one&gt;.</description>
      <category>kickjs</category>
      <category>nodejs</category>
    </item>
    <item>
      <title>Older</title>
      <link>https://example.test/articles/older</link>
      <guid isPermaLink="true">https://example.test/articles/older</guid>
      <pubDate>Tue, 15 Sep 2026 00:00:00 GMT</pubDate>
      <description>First.</description>
    </item>
  </channel>
</rss>
`,
);

const many = Array.from({ length: 25 }, (_, i) => ({ ...articles[1], slug: `a${i}` }));
assert.equal(rssXml(many, origin).match(/<item>/g)?.length, 20, "RSS keeps the newest 20");

const llms = llmsTxt(articles, origin);
assert.ok(llms.startsWith("# Felix Orinda\n\n> Kenyan software engineer"), "llms.txt header");
const sections = [...llms.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
assert.deepEqual(sections, ["Frameworks", "Built on them", "Tools and products", "Teaching", "Articles", "Contact"]);
assert.match(llms, /- \[clarusjs\]\(https:\/\/clarusjs\.com\): /);
assert.match(llms, /- \[kick\/db\]\(https:\/\/kickjs\.app\/guide\/database\): /, "the four project pages");
assert.match(llms, /- \[z-ui\]\(https:\/\/forinda\.github\.io\/z-ui-website\) \(early\): /);
assert.ok(llms.includes("- [Newer & better](https://example.test/articles/newer): Second <one>."));
assert.ok(llms.includes("- Website: https://example.test/"));
assert.ok(!llmsTxt([], origin).includes("## Articles"), "no empty Articles section");

console.log("feeds checks passed");
