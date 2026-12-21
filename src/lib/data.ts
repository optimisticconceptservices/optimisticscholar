import "server-only";
import { query, queryOne, type SqlValue } from "./db";

export interface Seo { seo_title: string; seo_description: string; focus_keyword: string; noindex: number }
export type Opportunity = {
  id: number; slug: string; title: string; type: string; provider: string; country: string;
  level: string; funding: string; amount: string; deadline: string | null; summary: string; body: string;
  official_url: string; image_url: string; verified_on: string | null; featured: number; published: number;
  created_at: string; updated_at: string;
} & Seo;
export type Article = {
  id: number; slug: string; title: string; category: string; excerpt: string; body: string; author: string;
  published_on: string | null; featured: number; published: number; created_at: string; updated_at: string; image_url: string;
} & Seo;
export interface Testimonial { id: number; title: string; quote: string; role: string; photo_url: string; achievement: string }
export type EventItem = {
  id: number; slug: string; title: string; kind: string; starts_at: string; ends_at: string | null; listed_until: string | null; mode: string;
  location: string; organiser: string; summary: string; body: string; registration_url: string; fee: string; published: number;
  created_at: string; updated_at: string;
} & Seo;

const today = () => new Date().toISOString().slice(0, 10);

// ── Opportunities ──────────────────────────────────────────────
export const OPPORTUNITY_SORTS = {
  deadline: "Closing date (soonest first)",
  newest: "Newest added",
  verified: "Recently verified",
} as const;
export const AVAILABILITY = {
  open: "Open now",
  closing: "Closing within 14 days",
  rolling: "Rolling / no fixed deadline",
  all: "All, including closed",
} as const;

export interface OpportunityFilters {
  q?: string; type?: string; level?: string; country?: string; funding?: string;
  /** Availability: open (default), closing, rolling, closed, all. "show=all" is the old spelling of "all". */
  status?: string; show?: "open" | "all";
  sort?: string;
}

const plusDays = (n: number) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export async function listOpportunities(f: OpportunityFilters = {}) {
  const where = ["published = 1"];
  const args: SqlValue[] = [];
  const status = f.status || (f.show === "all" ? "all" : "open");
  if (status === "open") { where.push("(deadline IS NULL OR deadline >= ?)"); args.push(today()); }
  if (status === "closing") { where.push("deadline >= ? AND deadline <= ?"); args.push(today(), plusDays(14)); }
  if (status === "rolling") where.push("deadline IS NULL");
  if (status === "closed") { where.push("deadline < ?"); args.push(today()); }
  if (f.type) { where.push("type = ?"); args.push(f.type); }
  if (f.level) { where.push("(level = ? OR level = 'any')"); args.push(f.level); }
  if (f.funding) { where.push("funding = ?"); args.push(f.funding); }
  if (f.country) { where.push("country ILIKE ?"); args.push(`%${f.country}%`); }
  if (f.q) {
    where.push("(title ILIKE ? OR summary ILIKE ? OR provider ILIKE ? OR country ILIKE ?)");
    const like = `%${f.q}%`; args.push(like, like, like, like);
  }
  // Order: closed ones most recently closed first; otherwise by the chosen sort.
  const order = status === "closed" ? "deadline DESC, id DESC"
    : f.sort === "newest" ? "created_at DESC, id DESC"
    : f.sort === "verified" ? "verified_on DESC NULLS LAST, id DESC"
    : "CASE WHEN deadline IS NULL THEN 1 ELSE 0 END, deadline ASC, id DESC";
  return query<Opportunity>(`SELECT * FROM opportunities WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT 200`, args);
}

/** Closed opportunities with how many people asked to be told when each reopens. */
export const closedOpportunities = (limit = 200) => query<Opportunity & { waiting: number }>(
  `SELECT o.*, (SELECT COUNT(*)::int FROM reopen_alerts r WHERE r.opportunity_id = o.id) AS waiting
   FROM opportunities o WHERE o.published = 1 AND o.deadline < ? ORDER BY o.deadline DESC LIMIT ?`, [today(), limit]);

export const featuredOpportunities = (limit = 4) => query<Opportunity>(
  `SELECT * FROM opportunities WHERE published = 1 AND (deadline IS NULL OR deadline >= ?)
   ORDER BY featured DESC, CASE WHEN deadline IS NULL THEN 1 ELSE 0 END, deadline ASC LIMIT ?`, [today(), limit]);

export const getOpportunity = (slug: string) =>
  queryOne<Opportunity>("SELECT * FROM opportunities WHERE slug = ? AND published = 1", [slug]);

export const relatedOpportunities = (o: Opportunity, limit = 3) => query<Opportunity>(
  `SELECT * FROM opportunities WHERE published = 1 AND id != ? AND (deadline IS NULL OR deadline >= ?)
   ORDER BY (type = ?) DESC, (level = ?) DESC, deadline ASC LIMIT ?`, [o.id, today(), o.type, o.level, limit]);

/** The how-to article written for a listing: one that links to it, leaving out round-ups that link to many listings. */
export const guideFor = (slug: string) => queryOne<Pick<Article, "slug" | "title" | "excerpt" | "image_url">>(
  `SELECT slug, title, excerpt, image_url FROM articles
   WHERE published = 1 AND POSITION(? IN body) > 0
     AND LENGTH(body) - LENGTH(REPLACE(body, '(/opportunities/', '')) <= 2 * LENGTH('(/opportunities/')
   ORDER BY published_on DESC, id DESC LIMIT 1`, [`(/opportunities/${slug})`]);

export const distinctCountries = async () =>
  (await query<{ country: string }>(
    "SELECT DISTINCT country FROM opportunities WHERE published = 1 AND country != '' ORDER BY country")).map((r) => r.country);

// ── Articles ───────────────────────────────────────────────────
export const ARTICLE_SORTS = { newest: "Newest first", oldest: "Oldest first", popular: "Most read" } as const;

export async function listArticles(category?: string, limit = 60, q?: string, sort?: string) {
  const where = ["a.published = 1"];
  const args: SqlValue[] = [];
  if (category) { where.push("a.category = ?"); args.push(category); }
  if (q) { where.push("(a.title ILIKE ? OR a.excerpt ILIKE ? OR a.body ILIKE ?)"); const like = `%${q}%`; args.push(like, like, like); }
  if (sort === "popular") {
    // Most read in the last 90 days (page views), then newest.
    return query<Article>(`SELECT a.* FROM articles a
      LEFT JOIN (SELECT slug, COUNT(*) AS n FROM page_views WHERE kind = 'article' AND day >= ? GROUP BY slug) v ON v.slug = a.slug
      WHERE ${where.join(" AND ")} ORDER BY COALESCE(v.n, 0) DESC, a.published_on DESC, a.id DESC LIMIT ?`, [plusDays(-90), ...args, limit]);
  }
  const order = sort === "oldest" ? "a.published_on ASC, a.id ASC" : sort === "newest" ? "a.published_on DESC, a.id DESC" : "a.featured DESC, a.published_on DESC, a.id DESC";
  return query<Article>(`SELECT a.* FROM articles a WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT ?`, [...args, limit]);
}

export const articleCounts = async () => Object.fromEntries(
  (await query<{ category: string; n: number }>("SELECT category, COUNT(*)::int AS n FROM articles WHERE published = 1 GROUP BY category"))
    .map((r) => [r.category, Number(r.n)])) as Record<string, number>;

export const latestArticles = (limit = 4) => query<Article>(
  "SELECT * FROM articles WHERE published = 1 ORDER BY published_on DESC, id DESC LIMIT ?", [limit]);

export const getArticle = (slug: string) =>
  queryOne<Article>("SELECT * FROM articles WHERE slug = ? AND published = 1", [slug]);

// ── Events ─────────────────────────────────────────────────────
export const upcomingEvents = (limit = 50) => query<EventItem>(
  "SELECT * FROM events WHERE published = 1 AND COALESCE(NULLIF(listed_until, ''), ends_at, starts_at) >= ? ORDER BY starts_at ASC LIMIT ?",
  [today(), limit]);

export async function listEvents(f: { when?: string; mode?: string; sort?: string } = {}, limit = 100) {
  const where = ["published = 1"];
  const args: SqlValue[] = [];
  const past = f.when === "past";
  where.push(past ? "COALESCE(NULLIF(listed_until, ''), ends_at, starts_at) < ?" : "COALESCE(NULLIF(listed_until, ''), ends_at, starts_at) >= ?"); args.push(today());
  if (f.mode && ["online", "in_person", "hybrid"].includes(f.mode)) { where.push("mode = ?"); args.push(f.mode); }
  const order = f.sort === "latest" || (past && f.sort !== "soonest") ? "starts_at DESC" : "starts_at ASC";
  return query<EventItem>(`SELECT * FROM events WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT ?`, [...args, limit]);
}

export const pastEvents = (limit = 12) => query<EventItem>(
  "SELECT * FROM events WHERE published = 1 AND COALESCE(NULLIF(listed_until, ''), ends_at, starts_at) < ? ORDER BY starts_at DESC LIMIT ?",
  [today(), limit]);

export const getEvent = (slug: string) =>
  queryOne<EventItem>("SELECT * FROM events WHERE slug = ? AND published = 1", [slug]);

// ── Testimonials ───────────────────────────────────────────
export const listTestimonials = (limit = 3) => query<Testimonial>(
  "SELECT id, title, quote, role, photo_url, achievement FROM testimonials WHERE published = 1 ORDER BY sort_order, id LIMIT ?", [limit]);

// ── Sitemap ────────────────────────────────────────────────────
export async function sitemapRows() {
  const [o, a, e] = await Promise.all([
    query<{ slug: string; updated_at: string }>("SELECT slug, updated_at FROM opportunities WHERE published = 1 AND noindex = 0"),
    query<{ slug: string; updated_at: string }>("SELECT slug, updated_at FROM articles WHERE published = 1 AND noindex = 0"),
    query<{ slug: string; updated_at: string }>("SELECT slug, updated_at FROM events WHERE published = 1 AND noindex = 0"),
  ]);
  return { opportunities: o, articles: a, events: e };
}

export const relatedArticles = (a: Article, limit = 3) => query<Article>(
  `SELECT * FROM articles WHERE published = 1 AND id != ?
   ORDER BY (category = ?) DESC, published_on DESC, id DESC LIMIT ?`, [a.id, a.category, limit]);
