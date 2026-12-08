import tailwindcss from "@tailwindcss/vite";
import clarusjs from "clarusjs/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tailwindcss(),
    clarusjs({
      // Static pages; on Netlify, redirects become real 301s.
      adapter: "netlify",
      // Canonical URLs, social cards, sitemap.xml and robots.txt.
      site: { url: "https://forindadev.netlify.app", name: "Felix Orinda", image: "/forinda.png" },
      head: {
        titleTemplate: "%s | Felix Orinda",
        tags: [["link", { rel: "icon", href: "/favicon.ico" }]],
      },
    }),
  ],
});
