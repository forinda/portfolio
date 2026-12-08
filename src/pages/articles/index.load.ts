import { listArticles } from "../../lib/articles.ts";

export function load() {
  return { articles: listArticles() };
}
