import { getPublicSiteContent } from "../lib/site-content";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const baseUrl = process.env.APP_URL || "https://bardapureproductions.com";
  const content = await getPublicSiteContent();
  const now = new Date();

  const staticRoutes = [
    "",
    "/about",
    "/work",
    "/events",
    "/creators",
    "/creators/ifi",
    "/creators/meetup",
    "/feedback",
    "/contact"
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/events" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.8
  }));

  const caseStudyRoutes = content.portfolio
    .filter((item) => item.slug)
    .map((item) => ({
      url: `${baseUrl}/work/${item.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7
    }));

  return [...staticRoutes, ...caseStudyRoutes];
}
