import { latestArticles, listOpportunities } from "@/lib/data";
import { SITE_NAME, SITE_URL } from "@/lib/format";

export const dynamic = "force-dynamic";

const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rfc822 = (d: string) => new Date(d.length > 10 ? d.replace(" ", "T") + "Z" : `${d}T09:00:00Z`).toUTCString();

/** RSS feed of the newest guides and opportunities, for feed readers and auto-posting tools. */
export async function GET() {
  const [articles, opps] = await Promise.all([latestArticles(30), listOpportunities()]);
  const items = [
    ...articles.map((a) => ({ title: a.title, link: `${SITE_URL}/articles/${a.slug}`, desc: a.excerpt, date: a.published_on || a.created_at, cat: "Guides & Research" })),
    ...opps.slice(0, 30).map((o) => ({ title: o.title, link: `${SITE_URL}/opportunities/${o.slug}`, desc: o.summary, date: o.created_at, cat: "Opportunities" })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${x(SITE_NAME)}</title>
<link>${SITE_URL}</link>
<description>Verified scholarships, research grants, academic opportunities and guides.</description>
<language>en-gb</language>
<atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
${items.map((i) => `<item><title>${x(i.title)}</title><link>${i.link}</link><guid>${i.link}</guid><category>${i.cat}</category><pubDate>${rfc822(i.date)}</pubDate><description>${x(i.desc)}</description></item>`).join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
