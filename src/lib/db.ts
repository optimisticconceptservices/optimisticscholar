import "server-only";
import { mkdirSync } from "node:fs";
import { createClient, type Client, type InValue } from "@libsql/client";
import { seedSampleData, seedTestimonials } from "./seed";

/**
 * One database client for the whole app.
 * Locally: a SQLite file (created automatically). Production: Turso (libsql://…).
 */
let client: Client | null = null;
let ready: Promise<void> | null = null;

function getClient(): Client {
  if (!client) {
    const url = process.env.DATABASE_URL || "file:data/scholar.db";
    if (url.startsWith("file:")) {
      const dir = url.slice(5).split("/").slice(0, -1).join("/");
      if (dir) mkdirSync(dir, { recursive: true });
    }
    client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  }
  return client;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS opportunities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'scholarship',
    provider TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    level TEXT NOT NULL DEFAULT 'any',
    funding TEXT NOT NULL DEFAULT 'fully_funded',
    amount TEXT NOT NULL DEFAULT '',
    deadline TEXT,
    summary TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    official_url TEXT NOT NULL DEFAULT '',
    verified_on TEXT,
    featured INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'guides',
    excerpt TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    author TEXT NOT NULL DEFAULT '',
    published_on TEXT,
    featured INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'webinar',
    starts_at TEXT NOT NULL,
    ends_at TEXT,
    mode TEXT NOT NULL DEFAULT 'online',
    location TEXT NOT NULL DEFAULT '',
    organiser TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    registration_url TEXT NOT NULL DEFAULT '',
    published INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT 'general',
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS testimonials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    quote TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT '',
    photo_url TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL DEFAULT 'opportunity',
    title TEXT NOT NULL,
    organisation TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    deadline TEXT,
    details TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_opp_pub ON opportunities (published, deadline)`,
  `CREATE INDEX IF NOT EXISTS idx_art_pub ON articles (published, published_on)`,
  `CREATE INDEX IF NOT EXISTS idx_evt_pub ON events (published, starts_at)`,
];

async function init() {
  const db = getClient();
  await db.batch(SCHEMA, "write");
  // Columns added after the first release (safe to re-run: "duplicate column" errors are ignored).
  for (const sql of [
    "ALTER TABLE opportunities ADD COLUMN image_url TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE articles ADD COLUMN image_url TEXT NOT NULL DEFAULT ''",
    // Visitor-submitted testimonials and newsletter preferences
    "ALTER TABLE testimonials ADD COLUMN email TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE testimonials ADD COLUMN submitted INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE subscribers ADD COLUMN interests TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE subscribers ADD COLUMN name TEXT NOT NULL DEFAULT ''",
    // SEO controls edited in the admin
    "ALTER TABLE opportunities ADD COLUMN seo_title TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE opportunities ADD COLUMN seo_description TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE opportunities ADD COLUMN focus_keyword TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE opportunities ADD COLUMN noindex INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE articles ADD COLUMN seo_title TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE articles ADD COLUMN seo_description TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE articles ADD COLUMN focus_keyword TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE articles ADD COLUMN noindex INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE events ADD COLUMN seo_title TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE events ADD COLUMN seo_description TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE events ADD COLUMN focus_keyword TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE events ADD COLUMN noindex INTEGER NOT NULL DEFAULT 0",
  ]) await db.execute(sql).catch(() => undefined);

  if (process.env.SEED_SAMPLE_DATA !== "false") {
    const count = async (t: string) => Number((await db.execute(`SELECT COUNT(*) AS n FROM ${t}`)).rows[0]?.n ?? 0);
    if ((await count("opportunities")) === 0) await seedSampleData(db);
    if ((await count("testimonials")) === 0) await seedTestimonials(db);
  }
}

export async function db(): Promise<Client> {
  if (!ready) ready = init().catch((e) => { ready = null; throw e; });
  await ready;
  return getClient();
}

/** Run a query and return plain objects. */
export async function query<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const res = await (await db()).execute({ sql, args });
  return res.rows.map((r) => ({ ...r })) as T[];
}

export async function queryOne<T>(sql: string, args: InValue[] = []): Promise<T | null> {
  return (await query<T>(sql, args))[0] ?? null;
}

export async function run(sql: string, args: InValue[] = []) {
  return (await db()).execute({ sql, args });
}
