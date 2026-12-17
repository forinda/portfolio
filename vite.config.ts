import tailwindcss from "@tailwindcss/vite";
import markdown, { highlightTemplates } from "@clarusjs/content";
import clarusjs from "clarusjs/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tailwindcss(),
    // Code samples in .tscl templates (<pre><code verbatim lang>), highlighted at build like the articles' code.
    highlightTemplates(),
    clarusjs({
      // Static pages; on Netlify, redirects become real 301s.
      adapter: "netlify",
      // Canonical URLs, social cards, sitemap.xml and robots.txt.
      site: { url: "https://forindadev.netlify.app", name: "Felix Orinda", image: "/forinda.png" },
      head: {
        titleTemplate: "%s | Felix Orinda",
        tags: [
          // The F/O mark (public/logo.svg is the large one, with its thirds grid).
          ["link", { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }],
          ["link", { rel: "icon", href: "/favicon.ico", sizes: "32x32" }],
          ["link", { rel: "apple-touch-icon", href: "/apple-touch-icon.png" }],
          ["meta", { name: "author", content: "Felix Orinda" }],
          ["meta", { property: "og:locale", content: "en_US" }],
          // public/forinda.png, the site.image clarusjs puts in og:image
          ["meta", { property: "og:image:width", content: "1200" }],
          ["meta", { property: "og:image:height", content: "630" }],
        ],
      },
      // public/fonts isn't hashed, so it isn't cached like /assets: without this every page load revalidated each font
      // and showed fallback text meanwhile. Changing a font file means giving it a new name.
      headers: { "/fonts/*": { "Cache-Control": "public, max-age=31536000, immutable" } },
      // Written after vite build by scripts/write-feeds.ts, so the link check can't see them yet.
      links: { ignore: ["/articles/rss.xml", "/llms.txt"] },
      // Articles: src/pages/articles/*.md, rendered in the article layout, each code block with a copy button.
      sources: [
        markdown({
          layout: "/src/layouts/article.tscl",
          components: "/src/components",
          copy: { tag: "copy-button", from: "/src/components/copy-button.tscl" },
        }),
      ],
    }),
  ],
});
