import { fetchMonthlyDownloads } from "../lib/npm.ts";
import { listProjects } from "../lib/projects.ts";

// The project from the page's address (clarusjs 0.24's load context has the request): its monthly downloads, at build.
export async function load({ request }: { request: Request }) {
  const slug = new URL(request.url).pathname.replace(/\/$/, "").split("/").pop();
  const project = listProjects().find((p) => p.slug === slug);
  return { downloads: project?.npm ? await fetchMonthlyDownloads(project.npm) : null };
}
