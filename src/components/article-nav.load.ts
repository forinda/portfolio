import { listArticles } from "../lib/articles.ts";

// clarusjs 0.24's load context has the request, not a url: the slug is the last path segment.
export function load({ request }: { request: Request }) {
  const slug = new URL(request.url).pathname.replace(/\/$/, "").split("/").pop();
  const all = listArticles();
  const at = all.findIndex((article) => article.slug === slug);
  if (at < 0) return { newer: null, older: null };
  return { newer: all[at - 1] ?? null, older: all[at + 1] ?? null };
}
