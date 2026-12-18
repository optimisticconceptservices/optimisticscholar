import { AUTHORS } from "@/lib/authors";
import type { MetadataRoute } from "next";
import { closedOpportunities, listOpportunities, listTestimonials, sitemapRows, upcomingEvents } from "@/lib/data";
import { COLLECTIONS, countrySlug, LEVEL_FACETS } from "@/lib/collections";
import { SITE_URL } from "@/lib/format";

export const dynamic = "force-dynamic";

const iso = (s: string) => new Date(s.replace(" ", "T") + "Z");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [rows, open, closed, events, stories] = await Promise.all([sitemapRows(), listOpportunities({ status: "open" }), closedOpportunities(), upcomingEvents(1), listTestimonials(1)]);
  const latest = (list: { updated_at: string }[]) => list.length ? iso(list.map((r) => r.updated_at).sort().at(-1)!) : undefined;
  const oppsUpdated = latest(rows.opportunities);
  const artsUpdated = latest(rows.articles);

  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: oppsUpdated, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/opportunities`, lastModified: oppsUpdated, changeFrequency: "daily", priority: 0.9 },
    ...(closed.length ? [{ url: `${SITE_URL}/opportunities/closed`, lastModified: oppsUpdated, changeFrequency: "weekly" as const, priority: 0.5 }] : []),
    ...["/articles", "/research", "/knowledge", "/learning"].map((p) => ({ url: `${SITE_URL}${p}`, lastModified: artsUpdated, changeFrequency: "weekly" as const, priority: 0.7 })),
    // Empty listing pages are noindex, so they are left out until they have entries.
    ...["/newsletter", "/submit", ...(events.length ? ["/events"] : []), ...(stories.length ? ["/testimonials"] : [])].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...AUTHORS.map((a) => ({ url: `${SITE_URL}/authors/${a.slug}`, lastModified: artsUpdated, changeFrequency: "monthly" as const, priority: 0.4 })),
    ...["/about", "/our-family", "/contact", "/privacy", "/terms", "/disclaimer"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];

  // Keyword landing pages: every type page, plus level / funding / country pages that have open listings.
  for (const c of Object.values(COLLECTIONS)) {
    const items = open.filter((o) => o.type === c.type);
    if (!items.length) continue; // an empty type page is noindex
    pages.push({ url: `${SITE_URL}${c.path}`, lastModified: latest(items), changeFrequency: "daily", priority: 0.9 });
    for (const [slug, l] of Object.entries(LEVEL_FACETS)) {
      const n = items.filter((o) => o.level === l.level || o.level === "any");
      if (n.length) pages.push({ url: `${SITE_URL}${c.path}/${slug}`, lastModified: latest(n), changeFrequency: "daily", priority: 0.8 });
    }
    const funded = items.filter((o) => o.funding === "fully_funded");
    if (funded.length) pages.push({ url: `${SITE_URL}${c.path}/fully-funded`, lastModified: latest(funded), changeFrequency: "daily", priority: 0.8 });
    const countries = new Set(items.flatMap((o) => o.country.split(",").map((s) => s.trim()).filter(Boolean)));
    for (const name of countries) {
      const n = items.filter((o) => o.country.split(",").map((s) => s.trim()).includes(name));
      pages.push({ url: `${SITE_URL}${c.path}/in-${countrySlug(name)}`, lastModified: latest(n), changeFrequency: "daily", priority: 0.7 });
    }
  }

  return [
    ...pages,
    ...rows.opportunities.map((r) => ({ url: `${SITE_URL}/opportunities/${r.slug}`, lastModified: iso(r.updated_at), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...rows.articles.map((r) => ({ url: `${SITE_URL}/articles/${r.slug}`, lastModified: iso(r.updated_at), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...rows.events.map((r) => ({ url: `${SITE_URL}/events/${r.slug}`, lastModified: iso(r.updated_at), changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
