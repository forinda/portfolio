---
layout: /src/layouts/project.tscl
title: z-ui
tagline: "Desktop UI in Zig, from scratch"
highlight: "Its own windowing, renderer and font engine. Early."
summary: "A lean, composable, cross-platform desktop UI framework in Zig, built from the ground up: its own Wayland backend (Win32 and Cocoa to come), software renderer and font engine. No toolkit underneath."
order: 4
early: true
links:
  - { label: Site, href: "https://forinda.github.io/z-ui-website" }
  - { label: GitHub, href: "https://github.com/forinda/z-ui" }
draft: true
sitemap: false
---

A lean, composable, cross-platform desktop UI framework in Zig, built from the ground up: its own Wayland backend (Win32 and Cocoa to come), software renderer and font engine. No toolkit underneath.

## What it is

zui is a desktop UI framework written from scratch in Zig: no browser engine, no C libraries, not even libc. It speaks to the operating system itself, draws its own pixels and reads its own fonts.

- **Platform:** the Wayland wire protocol over its own socket, D-Bus for the desktop's portals, AT-SPI for screen readers. Win32 and Cocoa are to come.
- **Rendering:** a software renderer with anti-aliased paths, gradients and clips, split across cores, redrawing only what changed.
- **Text:** its own font engine (TrueType, OpenType, CFF, colour emoji), shaping, bidirectional text and line breaking.
- **Widgets:** from buttons to tables, forms and menus, keyboard first and described for screen readers.

It is pre-alpha: it runs on Linux (Wayland) today. [swala](https://github.com/forinda/swala), a code editor built on it, drives the work.

## The story

> **Draft.** Felix will rewrite this section in his own words.

Apps like VS Code are great, but heavy: a browser runs underneath them. I wanted to know what it takes to build the layer a desktop app stands on, from the window down to the glyph, in one codebase I can read.

So z-ui goes further down than anything else I have built. It talks to the display server over its own socket, renders every pixel itself and reads font files on its own. It is the slowest of my projects to reach a release, because there is no toolkit underneath to lean on, and that is the point.
