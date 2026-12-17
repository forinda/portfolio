import { listProjects, otherProjects } from "../lib/projects.ts";

// The other projects, for the links at the end of a project page.
export function load({ request }: { request: Request }) {
  const slug = new URL(request.url).pathname.replace(/\/$/, "").split("/").pop();
  return { others: otherProjects(listProjects(), slug) };
}
