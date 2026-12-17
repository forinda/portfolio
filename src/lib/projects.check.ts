import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listProjects, otherProjects } from "./projects.ts";

const dir = mkdtempSync(join(tmpdir(), "projects-"));
const write = (name: string, frontmatter: string) => writeFileSync(join(dir, name), `---\n${frontmatter}\n---\n\n# Body\n`);

try {
  write("b.md", "title: B\ntagline: T\nhighlight: H\nsummary: S\norder: 2\nlinks:\n  - { label: GitHub, href: https://github.com/x/b }\ndraft: true\nsitemap: false");
  write("a.md", "title: A\ntagline: T\nhighlight: H\nsummary: S\norder: 1\nnpm: a\nlinks: []");
  writeFileSync(join(dir, "index.tscl"), "<h1>not a project</h1>");
  const projects = listProjects(dir);
  assert.deepEqual(projects.map((p) => p.slug), ["a", "b"], "by order");
  assert.equal(projects[1].draft, true);
  assert.equal(projects[0].early, false);
  assert.equal(projects[0].npm, "a");
  assert.deepEqual(projects[1].links, [{ label: "GitHub", href: "https://github.com/x/b" }]);

  write("c.md", "title: C\ntagline: T\nsummary: S\norder: 3\nlinks: []");
  assert.throws(() => listProjects(dir), /c\.md: "highlight" is required/);
  write("c.md", "title: C\ntagline: T\nhighlight: H\nsummary: S\norder: 3\nlinks: []\ndraft: true");
  assert.throws(() => listProjects(dir), /c\.md: a draft needs "sitemap: false"/);
  write("c.md", "title: C\ntagline: T\nhighlight: H\nsummary: S\norder: 3\nlinks:\n  - { label: X, href: http://x }");
  assert.throws(() => listProjects(dir), /c\.md: "links" must be/);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// The real pages parse (src/pages/work).
assert.deepEqual(listProjects().map((p) => p.slug), ["clarusjs", "kickjs", "kick-db", "z-ui"]);

{
  const p = (slug: string, draft: boolean) => ({ slug, draft }) as Parameters<typeof otherProjects>[0][number];
  const all = [p("a", false), p("b", true), p("c", false)];
  assert.deepEqual(otherProjects(all, "a").map((x) => x.slug), ["c"], "a published page never links a draft");
  assert.deepEqual(otherProjects(all, "b").map((x) => x.slug), ["a", "c"], "a draft links the others, drafts included");
}

console.log("projects checks passed");
