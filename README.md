# Felix Orinda: portfolio

My site, [forinda.org](https://forinda.org). Built with [clarusjs](https://clarusjs.com): every
page is static HTML, and only the interactive bits (theme toggle, mobile menu, copy and share buttons, consent banner)
ship JavaScript.

## Layout

- `src/pages/`: routes. `index.tscl` is the homepage, `articles/*.md` are the articles (Markdown, rendered in
  `src/layouts/article.tscl`).
- `src/components/`: components, used by their kebab-case name.
- `src/data/content.ts`: everything the homepage lists (frameworks, projects, experience, links).
- `src/lib/`: helpers, each with a `*.check.ts` beside it.
- `scripts/write-feeds.ts`: writes `/articles/rss.xml` and `/llms.txt` after the build.
- `scripts/check-dist.ts`: checks the built site.

## Commands

```sh
pnpm install
pnpm dev          # dev server
pnpm build        # static site in dist/client, then the feeds
pnpm preview      # serve dist/client
pnpm check        # logic checks (src/**/*.check.ts)
pnpm check:dist   # checks the built site (run after pnpm build)
pnpm typecheck    # clarusjs check: templates and TypeScript
```

## Writing an article

Add `src/pages/articles/<slug>.md` with frontmatter:

```yaml
---
title: "The title"
summary: One or two sentences, 200 characters at most.
published: 2026-12-08
tags: [kickjs, nodejs]
# updated: 2026-12-10
# draft: true    (left out of lists and feeds, and marked noindex)
---
```

Code blocks take a file title as `` ```ts [src/index.ts] ``.

## Deploy

GitHub Pages, at https://forinda.org (`public/CNAME`; the repository's Pages source is GitHub Actions).
`.github/workflows/pages.yml` checks and builds `dist/client` on every pull request, and deploys it on every push to
main, by hand (Actions, Pages, Run workflow) and once a day, so the homepage's npm downloads, read at build time, stay
fresh. Build environment, set in the workflow:

- `VITE_GTAG_ID`: GA4 measurement id (`G-…`, public: it's in every page). Without it there is no analytics and no
  consent banner.
