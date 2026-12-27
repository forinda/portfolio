---
layout: /src/layouts/project.tscl
title: z-ui
tagline: "Desktop UI in Zig, from scratch"
highlight: "Its own windowing, renderer and font engine. Early."
summary: "A lean, composable, cross-platform desktop UI framework in Zig, built from the ground up: its own Wayland and X11 backends (Win32 and Cocoa to come), software renderer and font engine. No toolkit underneath."
order: 4
early: true
links:
  - { label: Site, href: "https://zui.forinda.org" }
  - { label: GitHub, href: "https://github.com/forinda/z-ui" }
draft: true
sitemap: false
---

A lean, composable, cross-platform desktop UI framework in Zig, built from the ground up: its own Wayland and X11 backends (Win32 and Cocoa to come), software renderer and font engine. No toolkit underneath.

## What it is

zui is a desktop UI framework written from scratch in Zig: no browser engine, no C libraries, not even libc. It speaks to the operating system itself, draws its own pixels and reads its own fonts.

- **Platform:** the Wayland wire protocol over its own socket, with X11 as a fallback, D-Bus for the desktop's portals, AT-SPI for screen readers. Win32 and Cocoa are to come.
- **Rendering:** a software renderer with anti-aliased paths, gradients and clips, split across cores, redrawing only what changed.
- **Text:** its own font engine (TrueType, OpenType, CFF, colour emoji), shaping, bidirectional text and line breaking.
- **Widgets:** from buttons to tables, forms and menus, keyboard first and described for screen readers.
- **Media:** its own decoders for PNG, JPEG, GIF, SVG and PDF, written defensively: untrusted input returns an error, never reads out of bounds.

It is pre-alpha: it runs on Linux (Wayland or X11) today. [swala](https://swala.forinda.org), a code editor built on it, drives the work; [zui Studio](https://github.com/forinda/zui-studio), a visual designer for zui's screens, is built on it too.

## The story

> **Draft.** Felix will rewrite this section in his own words.

Apps like VS Code are great, but heavy: a browser runs underneath them. z-ui is meant as the base for fast, compact desktop apps, with everything from the window to the glyph in one codebase you can read.

So z-ui goes further down than anything else I have built. It talks to the display server over its own socket, renders every pixel itself and reads font files on its own, with no toolkit underneath. swala, the code editor built on it, decides what it needs next.
