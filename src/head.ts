// Runs on every page's <head> (see the head option in vite.config.ts).
import { GTAG_ID, gtagBootstrap } from "./lib/analytics.ts";

// Consent Mode defaults go in before gtag.js loads: analytics storage stays denied until the visitor accepts.
const analytics = GTAG_ID
  ? `<script>${gtagBootstrap(GTAG_ID)}</script><script async src="https://www.googletagmanager.com/gtag/js?id=${GTAG_ID}"></script>`
  : "";

export function transformHead(head: string): string {
  return `${head}<meta name="generator" content="clarusjs">${analytics}`;
}
