import { projects } from "@/data/projects";
export default function sitemap() {
  return ["/", "/recruiter", ...projects.map((p) => "/projects/" + p.id)].map(
    (path) => ({
      url: new URL(
        path,
        process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4173",
      ).href,
    }),
  );
}
