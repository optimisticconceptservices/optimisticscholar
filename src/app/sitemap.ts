import type { MetadataRoute } from "next";
import { sitemapRows } from "@/lib/data";
import { SITE_URL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await sitemapRows();
  const iso = (s: string) => new Date(s.replace(" ", "T") + "Z");
  const staticPages = ["", "/opportunities", "/opportunities/closed", "/articles", "/research", "/knowledge", "/learning", "/events", "/about", "/contact", "/submit", "/newsletter", "/testimonials", "/privacy", "/terms", "/disclaimer"]
    .map((p) => ({ url: `${SITE_URL}${p}` }));
  return [
    ...staticPages,
    ...rows.opportunities.map((r) => ({ url: `${SITE_URL}/opportunities/${r.slug}`, lastModified: iso(r.updated_at) })),
    ...rows.articles.map((r) => ({ url: `${SITE_URL}/articles/${r.slug}`, lastModified: iso(r.updated_at) })),
    ...rows.events.map((r) => ({ url: `${SITE_URL}/events/${r.slug}`, lastModified: iso(r.updated_at) })),
  ];
}
