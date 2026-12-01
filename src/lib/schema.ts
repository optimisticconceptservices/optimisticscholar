/**
 * Postgres schema. Runs automatically on first connection (every statement is
 * safe to re-run), so a fresh Supabase project sets itself up.
 *
 * Dates are stored as ISO text ("2026-12-08", "2026-12-08T14:00", "2026-11-29 10:15:00")
 * so they display exactly as entered, with no time-zone surprises.
 */
const NOW = "to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')";
const SEO = `
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  focus_keyword TEXT NOT NULL DEFAULT '',
  noindex INTEGER NOT NULL DEFAULT 0,`;
const STAMPS = `
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW}`;

export const TABLES = ["opportunities", "articles", "events", "subscribers", "messages", "testimonials", "submissions", "schema_meta"];

/** Bump this whenever SCHEMA_SQL changes, so existing databases apply the change once. */
export const SCHEMA_VERSION = 2;

export const SCHEMA_SQL = `
-- Runs inside one transaction (see db.ts): all or nothing. SET LOCAL keeps the
-- timeout to this setup only (Supabase's pooler shares connections between requests).
SET LOCAL lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS schema_meta (
  id INTEGER PRIMARY KEY,
  version INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS opportunities (
  id SERIAL PRIMARY KEY,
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
  image_url TEXT NOT NULL DEFAULT '',
  verified_on TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0,${SEO}${STAMPS}
);

CREATE TABLE IF NOT EXISTS articles (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'guides',
  excerpt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  published_on TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0,${SEO}${STAMPS}
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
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
  published INTEGER NOT NULL DEFAULT 0,${SEO}${STAMPS}
);

CREATE TABLE IF NOT EXISTS subscribers (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  interests TEXT NOT NULL DEFAULT '',
  -- Consent record (NDPA / GDPR): which form, which wording, and when.
  source TEXT NOT NULL DEFAULT '',
  consent_version TEXT NOT NULL DEFAULT '',
  consent_at TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
-- Added in schema version 2 (no-ops on databases created with them).
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT '';
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS consent_version TEXT NOT NULL DEFAULT '';
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS consent_at TEXT;

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS testimonials (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  quote TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  submitted INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0,${STAMPS}
);

CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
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
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE INDEX IF NOT EXISTS idx_opp_pub ON opportunities (published, deadline);
CREATE INDEX IF NOT EXISTS idx_art_pub ON articles (published, published_on);
CREATE INDEX IF NOT EXISTS idx_evt_pub ON events (published, starts_at);
CREATE INDEX IF NOT EXISTS idx_sub_status ON submissions (status, created_at);

-- Supabase exposes tables in "public" through its REST API using the publishable key.
-- Row Level Security with no policies blocks that API completely; the website's own
-- server connection (the table owner) is unaffected. Never add public policies here.
${TABLES.map((t) => `ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`).join("\n")}

INSERT INTO schema_meta (id, version) VALUES (1, ${SCHEMA_VERSION})
  ON CONFLICT (id) DO UPDATE SET version = EXCLUDED.version;
`;
