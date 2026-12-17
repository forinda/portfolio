---
layout: /src/layouts/project.tscl
title: clarusjs
tagline: "Clear, compiled views"
highlight: "Compiles templates to plain server HTML; JavaScript only for the islands. This site runs on it."
summary: "A web framework that compiles templates to plain server HTML and ships JavaScript only for the interactive islands. SSR, SSG and CSR from one component model, on Vite, with type-checked props and errors that name the file, line and column."
order: 1
npm: "clarusjs"
command: "npm add clarusjs"
links:
  - { label: Docs, href: "https://clarusjs.com" }
  - { label: UI, href: "https://ui.clarusjs.com" }
  - { label: GitHub, href: "https://github.com/forinda/clarusjs" }
draft: true
sitemap: false
---

A web framework that compiles templates to plain server HTML and ships JavaScript only for the interactive islands. SSR, SSG and CSR from one component model, on Vite, with type-checked props and errors that name the file, line and column.

## Get started

A component with a script is an island: the server renders its HTML, and the browser attaches the script to it without rendering it again.

```tscl [click-counter.tscl]
<script lang="ts">
  const { start = 0 } = defProps<{ start?: number }>()
  let count = state(start)
  function add() { count++ }
</script>

<button (click)="add()">Clicked {{ count }} times</button>
```

## Packages

- `@clarusjs/content`: Markdown pages with frontmatter, layouts and components
- `@clarusjs/ui`: Styled, accessible components, light and dark
- `@clarusjs/ui-primitives`: Focus, typeahead, dismiss and positioning behaviours
- `@clarusjs/editor`: Rich-text editor that also validates and renders on the server
- `@clarusjs/language-server`: Template errors and completion in any editor
- `@clarusjs/ai`: MCP server, AGENTS.md and an agent skill
- `@clarusjs/theme-docs`
- `@clarusjs/eslint-plugin`
- `@clarusjs/prettier-plugin`

## The story

> **Draft.** Felix will rewrite this section in his own words.

I like to know where every line of my code runs. With most frameworks I couldn't tell: a component rendered on the server, then rendered again in the browser to "hydrate", and the page shipped JavaScript for parts that never change.

clarusjs answers that question in the compiler. A component without a script is HTML only and ships nothing. A component with one becomes an island: the server sends its HTML with small markers around the parts that can change, and the browser wires signals to those markers instead of rendering the component a second time. Nothing renders twice, so nothing can mismatch.

The rules came from the same place: errors name the file, line and column; compiled output stays readable; the browser runtime has a size budget that is a test. I built the docs site with clarusjs itself, so every feature exists because a real page needed it, and this site is built with it too.
