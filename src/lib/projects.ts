import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

/** A project page (src/pages/work/*.md): its frontmatter is also the homepage card, so the two can't disagree. */
export type ProjectPage = {
  slug: string;
  title: string;
  tagline: string;
  /** One sentence for the homepage card. */
  highlight: string;
  /** The page's meta description. */
  summary: string;
  /** Homepage order, lowest first. */
  order: number;
  npm?: string;
  early: boolean;
  command?: string;
  links: { label: string; href: string }[];
  /** Built but noindex, out of the sitemap, and not linked from the homepage. */
  draft: boolean;
};

// From the project root, as listArticles() does: this module is bundled into dist/server.
const WORK = join(process.cwd(), "src", "pages", "work");

function fail(slug: string, reason: string): never {
  throw new Error(`${slug}.md: ${reason}`);
}

export function parseProjectFrontmatter(slug: string, data: unknown): ProjectPage {
  if (typeof data !== "object" || data === null) fail(slug, "missing frontmatter");
  const fm = data as Record<string, unknown>;
  const text = (key: string) => {
    const value = fm[key];
    if (typeof value !== "string" || !value.trim()) fail(slug, `"${key}" is required`);
    return value.trim();
  };
  const optional = (key: string) => {
    const value = fm[key];
    if (value === undefined) return undefined;
    if (typeof value !== "string" || !value.trim()) fail(slug, `"${key}" must be text`);
    return value.trim();
  };
  const { order, links = [], early = false, draft = false, sitemap } = fm;
  if (typeof order !== "number" || !Number.isFinite(order)) fail(slug, '"order" must be a number');
  if (
    !Array.isArray(links) ||
    !links.every((l) => typeof l?.label === "string" && typeof l?.href === "string" && l.href.startsWith("https://"))
  ) {
    fail(slug, '"links" must be a list of { label, href } with https:// addresses');
  }
  if (typeof early !== "boolean") fail(slug, '"early" must be true or false');
  if (typeof draft !== "boolean") fail(slug, '"draft" must be true or false');
  if (draft && sitemap !== false) fail(slug, 'a draft needs "sitemap: false"');
  const npm = optional("npm"), command = optional("command");
  return {
    slug,
    title: text("title"),
    tagline: text("tagline"),
    highlight: text("highlight"),
    summary: text("summary"),
    order,
    ...(npm === undefined ? {} : { npm }),
    early,
    ...(command === undefined ? {} : { command }),
    links: links.map((l: { label: string; href: string }) => ({ label: l.label, href: l.href })),
    draft,
  };
}

/** Every project page, drafts included (their cards show, unlinked), in homepage order. */
export function listProjects(dir = WORK): ProjectPage[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const source = readFileSync(join(dir, name), "utf8");
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
      return parseProjectFrontmatter(name.slice(0, -".md".length), frontmatter === undefined ? null : parse(frontmatter));
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

/** The projects a page's footer links: the others, and from a published page only published ones (drafts stay unlinked). */
export function otherProjects<P extends { slug: string; draft: boolean }>(all: P[], slug: string | undefined): P[] {
  const self = all.find((p) => p.slug === slug);
  return all.filter((p) => p.slug !== slug && (!p.draft || self?.draft !== false));
}
