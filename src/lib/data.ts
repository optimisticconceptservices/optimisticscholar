import "server-only";
import type { InValue } from "@libsql/client";
import { query, queryOne } from "./db";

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
export interface Testimonial { id: number; title: string; quote: string; role: string; photo_url: string }
export type EventItem = {
  id: number; slug: string; title: string; kind: string; starts_at: string; ends_at: string | null; mode: string;
  location: string; organiser: string; summary: string; body: string; registration_url: string; published: number;
  created_at: string; updated_at: string;
} & Seo;

const today = () => new Date().toISOString().slice(0, 10);

// ── Opportunities ──────────────────────────────────────────────
export interface OpportunityFilters {
  q?: string; type?: string; level?: string; country?: string; funding?: string; show?: "open" | "all";
}

export async function listOpportunities(f: OpportunityFilters = {}) {
  const where = ["published = 1"];
  const args: InValue[] = [];
  if (f.show !== "all") { where.push("(deadline IS NULL OR deadline >= ?)"); args.push(today()); }
  if (f.type) { where.push("type = ?"); args.push(f.type); }
  if (f.level) { where.push("(level = ? OR level = 'any')"); args.push(f.level); }
  if (f.funding) { where.push("funding = ?"); args.push(f.funding); }
  if (f.country) { where.push("country LIKE ?"); args.push(`%${f.country}%`); }
  if (f.q) {
    where.push("(title LIKE ? OR summary LIKE ? OR provider LIKE ? OR country LIKE ?)");
    const like = `%${f.q}%`; args.push(like, like, like, like);
  }
  return query<Opportunity>(
    `SELECT * FROM opportunities WHERE ${where.join(" AND ")}
     ORDER BY CASE WHEN deadline IS NULL THEN 1 ELSE 0 END, deadline ASC, id DESC LIMIT 200`, args);
}

export const featuredOpportunities = (limit = 4) => query<Opportunity>(
  `SELECT * FROM opportunities WHERE published = 1 AND (deadline IS NULL OR deadline >= ?)
   ORDER BY featured DESC, CASE WHEN deadline IS NULL THEN 1 ELSE 0 END, deadline ASC LIMIT ?`, [today(), limit]);

export const getOpportunity = (slug: string) =>
  queryOne<Opportunity>("SELECT * FROM opportunities WHERE slug = ? AND published = 1", [slug]);

export const relatedOpportunities = (o: Opportunity, limit = 3) => query<Opportunity>(
  `SELECT * FROM opportunities WHERE published = 1 AND id != ? AND (deadline IS NULL OR deadline >= ?)
   ORDER BY (type = ?) DESC, (level = ?) DESC, deadline ASC LIMIT ?`, [o.id, today(), o.type, o.level, limit]);

export const distinctCountries = async () =>
  (await query<{ country: string }>(
    "SELECT DISTINCT country FROM opportunities WHERE published = 1 AND country != '' ORDER BY country")).map((r) => r.country);

// ── Articles ───────────────────────────────────────────────────
export async function listArticles(category?: string, limit = 60, q?: string) {
  const where = ["published = 1"];
  const args: InValue[] = [];
  if (category) { where.push("category = ?"); args.push(category); }
  if (q) { where.push("(title LIKE ? OR excerpt LIKE ? OR body LIKE ?)"); const like = `%${q}%`; args.push(like, like, like); }
  return query<Article>(`SELECT * FROM articles WHERE ${where.join(" AND ")}
   ORDER BY featured DESC, published_on DESC, id DESC LIMIT ?`, [...args, limit]);
}

export const articleCounts = async () => Object.fromEntries(
  (await query<{ category: string; n: number }>("SELECT category, COUNT(*) AS n FROM articles WHERE published = 1 GROUP BY category"))
    .map((r) => [r.category, Number(r.n)])) as Record<string, number>;

export const latestArticles = (limit = 4) => query<Article>(
  "SELECT * FROM articles WHERE published = 1 ORDER BY published_on DESC, id DESC LIMIT ?", [limit]);

export const getArticle = (slug: string) =>
  queryOne<Article>("SELECT * FROM articles WHERE slug = ? AND published = 1", [slug]);

// ── Events ─────────────────────────────────────────────────────
export const upcomingEvents = (limit = 50) => query<EventItem>(
  "SELECT * FROM events WHERE published = 1 AND COALESCE(ends_at, starts_at) >= ? ORDER BY starts_at ASC LIMIT ?",
  [today(), limit]);

export const pastEvents = (limit = 12) => query<EventItem>(
  "SELECT * FROM events WHERE published = 1 AND COALESCE(ends_at, starts_at) < ? ORDER BY starts_at DESC LIMIT ?",
  [today(), limit]);

export const getEvent = (slug: string) =>
  queryOne<EventItem>("SELECT * FROM events WHERE slug = ? AND published = 1", [slug]);

// ── Testimonials ───────────────────────────────────────────
export const listTestimonials = (limit = 3) => query<Testimonial>(
  "SELECT id, title, quote, role, photo_url FROM testimonials WHERE published = 1 ORDER BY sort_order, id LIMIT ?", [limit]);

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
