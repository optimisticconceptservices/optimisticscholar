import "server-only";
import { query, queryOne, run, type SqlValue } from "./db";

/** Reporting over the privacy-friendly page_views / site_events tables (see /api/t). */

const dayStr = (d: Date) => d.toISOString().slice(0, 10);
export function rangeStart(days: number, offset = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - (days - 1) - offset);
  return dayStr(d);
}

/** Raw analytics are kept for 13 months (privacy policy). */
export async function purgeOldAnalytics() {
  const d = new Date(); d.setUTCMonth(d.getUTCMonth() - 13);
  const cutoff = dayStr(d);
  await Promise.all([run("DELETE FROM page_views WHERE day < ?", [cutoff]), run("DELETE FROM site_events WHERE day < ?", [cutoff])]);
}

const n = (v: unknown) => Number(v ?? 0);

export async function overview(days: number) {
  const from = rangeStart(days), prevFrom = rangeStart(days, days), prevTo = rangeStart(1, days);
  const totals = async (a: string, b: string | null) => {
    const args: SqlValue[] = b ? [a, b] : [a];
    const cond = b ? "day >= ? AND day <= ?" : "day >= ?";
    const [v, e] = await Promise.all([
      // Visitors are counted per day (the anonymous visitor code changes daily), then summed.
      queryOne<{ views: number; visitors: number }>(`SELECT COALESCE(SUM(c), 0)::int AS views, COALESCE(SUM(dv), 0)::int AS visitors
        FROM (SELECT day, COUNT(*) AS c, COUNT(DISTINCT visitor) AS dv FROM page_views WHERE ${cond} GROUP BY day) d`, args),
      query<{ name: string; c: number }>(`SELECT name, COUNT(*)::int AS c FROM site_events WHERE ${cond} GROUP BY name`, args),
    ]);
    const ev = Object.fromEntries(e.map((r) => [r.name, n(r.c)]));
    return { views: n(v?.views), visitors: n(v?.visitors), ev };
  };
  const [cur, prev, subs, prevSubs, alerts] = await Promise.all([
    totals(from, null), totals(prevFrom, prevTo),
    queryOne<{ c: number }>("SELECT COUNT(*)::int AS c FROM subscribers WHERE created_at >= ?", [from]),
    queryOne<{ c: number }>("SELECT COUNT(*)::int AS c FROM subscribers WHERE created_at >= ? AND created_at < ?", [prevFrom, from]),
    queryOne<{ c: number }>("SELECT COUNT(*)::int AS c FROM reopen_alerts WHERE created_at >= ?", [from]),
  ]);
  return { cur, prev, subscribers: n(subs?.c), prevSubscribers: n(prevSubs?.c), alerts: n(alerts?.c) };
}

export async function dailySeries(days: number) {
  const from = rangeStart(days);
  const rows = await query<{ day: string; views: number; visitors: number }>(
    "SELECT day, COUNT(*)::int AS views, COUNT(DISTINCT visitor)::int AS visitors FROM page_views WHERE day >= ? GROUP BY day", [from]);
  const map = new Map(rows.map((r) => [r.day, r]));
  return Array.from({ length: days }, (_, i) => {
    const day = rangeStart(days - i); // oldest first, ending today
    const r = map.get(day);
    return { day, views: n(r?.views), visitors: n(r?.visitors) };
  });
}

export const topPages = (days: number, limit = 10) => query<{ path: string; views: number; visitors: number }>(
  `SELECT path, COUNT(*)::int AS views, COUNT(DISTINCT day || visitor)::int AS visitors FROM page_views
   WHERE day >= ? GROUP BY path ORDER BY views DESC LIMIT ?`, [rangeStart(days), limit]);

export const topOpportunities = (days: number, limit = 10) => query<{ slug: string; title: string; views: number; applies: number; waiting: number; deadline: string | null }>(
  `SELECT v.slug, COALESCE(o.title, v.slug) AS title, o.deadline, v.views::int AS views,
     COALESCE(a.applies, 0)::int AS applies,
     (SELECT COUNT(*)::int FROM reopen_alerts r WHERE r.opportunity_id = o.id) AS waiting
   FROM (SELECT slug, COUNT(*) AS views FROM page_views WHERE kind = 'opportunity' AND day >= ?1 GROUP BY slug) v
   LEFT JOIN opportunities o ON o.slug = v.slug
   LEFT JOIN (SELECT slug, COUNT(*) AS applies FROM site_events WHERE name = 'apply' AND kind = 'opportunity' AND day >= ?1 GROUP BY slug) a ON a.slug = v.slug
   ORDER BY v.views DESC LIMIT ?2`, [rangeStart(days), limit]);

export const topArticles = (days: number, limit = 10) => query<{ slug: string; title: string; views: number; reads: number }>(
  `SELECT v.slug, COALESCE(x.title, v.slug) AS title, v.views::int AS views, COALESCE(r.reads, 0)::int AS reads
   FROM (SELECT slug, COUNT(*) AS views FROM page_views WHERE kind = 'article' AND day >= ?1 GROUP BY slug) v
   LEFT JOIN articles x ON x.slug = v.slug
   LEFT JOIN (SELECT slug, COUNT(*) AS reads FROM site_events WHERE name = 'read' AND day >= ?1 GROUP BY slug) r ON r.slug = v.slug
   ORDER BY v.views DESC LIMIT ?2`, [rangeStart(days), limit]);

const breakdown = (col: "referrer" | "country" | "device", days: number, limit = 8) => query<{ label: string; views: number }>(
  `SELECT ${col} AS label, COUNT(*)::int AS views FROM page_views WHERE day >= ? GROUP BY ${col} ORDER BY views DESC LIMIT ?`, [rangeStart(days), limit]);
export const referrers = (days: number) => breakdown("referrer", days, 10);
export const countries = (days: number) => breakdown("country", days, 10);
export const devices = (days: number) => breakdown("device", days, 3);

export const searches = (days: number, limit = 12) => query<{ query: string; times: number; results: number | null }>(
  `SELECT query, COUNT(*)::int AS times, ROUND(AVG(results))::int AS results FROM page_views
   WHERE day >= ? AND query <> '' GROUP BY query ORDER BY times DESC LIMIT ?`, [rangeStart(days), limit]);

export const eventBreakdown = (name: string, days: number) => query<{ value: string; c: number }>(
  "SELECT value, COUNT(*)::int AS c FROM site_events WHERE name = ? AND day >= ? GROUP BY value ORDER BY c DESC", [name, rangeStart(days)]);

export const signupSources = (days: number) => query<{ source: string; c: number }>(
  "SELECT COALESCE(NULLIF(source, ''), 'before tracking') AS source, COUNT(*)::int AS c FROM subscribers WHERE created_at >= ? GROUP BY 1 ORDER BY c DESC", [rangeStart(days)]);

/** Stats for one item, shown in the admin editor. */
export async function itemStats(kind: string, slug: string, days = 30) {
  const from = rangeStart(days);
  const [v, e] = await Promise.all([
    queryOne<{ views: number; visitors: number }>("SELECT COUNT(*)::int AS views, COUNT(DISTINCT day || visitor)::int AS visitors FROM page_views WHERE kind = ? AND slug = ? AND day >= ?", [kind, slug, from]),
    query<{ name: string; c: number }>("SELECT name, COUNT(*)::int AS c FROM site_events WHERE kind = ? AND slug = ? AND day >= ? GROUP BY name", [kind, slug, from]),
  ]);
  return { views: n(v?.views), visitors: n(v?.visitors), ev: Object.fromEntries(e.map((r) => [r.name, n(r.c)])) as Record<string, number> };
}
