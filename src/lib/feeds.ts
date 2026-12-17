import { builtOn, hero, socialLinks, teaching, tools, type Project } from "../data/content.ts";
import { listProjects } from "./projects.ts";
import type { ArticleMeta } from "./frontmatter.ts";
import { escapeXml } from "./site.ts";

/** RSS 2.0 for /articles/rss.xml: the newest 20 articles. */
export function rssXml(articles: ArticleMeta[], origin: string): string {
  const items = articles.slice(0, 20).map((article) => {
    const url = escapeXml(`${origin}/articles/${article.slug}`);
    return [
      "    <item>",
      `      <title>${escapeXml(article.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${new Date(`${article.published}T00:00:00Z`).toUTCString()}</pubDate>`,
      `      <description>${escapeXml(article.summary)}</description>`,
      ...article.tags.map((tag) => `      <category>${escapeXml(tag)}</category>`),
      "    </item>",
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>Felix Orinda: Articles</title>",
    `    <link>${escapeXml(`${origin}/articles`)}</link>`,
    "    <description>Notes on building frameworks and developer tools, open source for developers anywhere.</description>",
    "    <language>en</language>",
    `    <atom:link href="${escapeXml(`${origin}/articles/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

const entry = (p: { name: string; links: Project["links"] }, text: string, early = false) =>
  `- [${p.name}](${p.links[0].href})${early ? " (early)" : ""}: ${text}`;

/** /llms.txt (llmstxt.org): who this is and what he builds, for AI tools. */
export function llmsTxt(articles: ArticleMeta[], origin: string): string {
  const lines = [
    "# Felix Orinda",
    "",
    `> ${hero.statement}`,
    "",
    hero.intro,
    "",
    "## Frameworks",
    "",
    ...listProjects().map((p) => entry({ name: p.title, links: p.links }, p.summary, p.early)),
    "",
    "## Built on them",
    "",
    ...builtOn.map((p) => entry(p, p.description)),
    "",
    "## Tools and products",
    "",
    ...tools.map((p) => entry(p, p.description)),
    "",
    "## Teaching",
    "",
    ...teaching.map((p) => entry(p, p.description)),
    "",
  ];
  if (articles.length > 0) {
    lines.push(
      "## Articles",
      "",
      ...articles.map((a) => `- [${a.title}](${origin}/articles/${a.slug}): ${a.summary}`),
      "",
    );
  }
  lines.push(
    "## Contact",
    "",
    `- Email: ${socialLinks.email}`,
    `- GitHub: ${socialLinks.github}`,
    `- LinkedIn: ${socialLinks.linkedin}`,
    `- Website: ${origin}/`,
    "",
  );
  return lines.join("\n");
}
