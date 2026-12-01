-- ============================================================================
-- Optimistic Scholar — database schema (Postgres / Supabase), version 5
-- GENERATED from src/lib/schema.ts by `npm run db:schema` — edit that file, not this one.
--
-- You normally do NOT need to run this: the website creates and updates these
-- tables by itself on its first request. Use it to set up a database by hand
-- (Supabase → SQL Editor → New query → paste → Run), to review the structure,
-- or to rebuild an empty database. Every statement is safe to run again.
--
-- Tables: opportunities, articles, events, subscribers, messages, testimonials, submissions, page_views, site_events, reopen_alerts, redirects, broken_links, schema_meta
--   opportunities  scholarships, fellowships, grants, jobs, programmes
--   articles       Research / Knowledge / Learning posts (category column)
--   events         conferences, webinars, workshops
--   subscribers    newsletter sign-ups (email, name, chosen topics)
--   messages       contact-form messages
--   testimonials   scholar stories (visitor submissions wait for review)
--   submissions    "Suggest something" inbox
--   schema_meta    schema version, so updates are applied once
--
-- Security: Row Level Security is enabled on every table with no policies,
-- so Supabase's public API (publishable/anon key) cannot read or write
-- anything. Only the website's server connection (the table owner) can.
-- ============================================================================

BEGIN;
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
  published INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  focus_keyword TEXT NOT NULL DEFAULT '',
  noindex INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
  updated_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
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
  published INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  focus_keyword TEXT NOT NULL DEFAULT '',
  noindex INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
  updated_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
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
  published INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  focus_keyword TEXT NOT NULL DEFAULT '',
  noindex INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
  updated_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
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
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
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
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS testimonials (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  quote TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  achievement TEXT NOT NULL DEFAULT '',    -- e.g. "Won a fully funded master's scholarship, 2026"
  submitted INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
  updated_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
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
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
);

CREATE INDEX IF NOT EXISTS idx_opp_pub ON opportunities (published, deadline);
CREATE INDEX IF NOT EXISTS idx_art_pub ON articles (published, published_on);
CREATE INDEX IF NOT EXISTS idx_evt_pub ON events (published, starts_at);
CREATE INDEX IF NOT EXISTS idx_sub_status ON submissions (status, created_at);

-- ── Version 3: privacy-friendly usage analytics and reopen alerts ──
-- No cookies, no IP addresses: "visitor" is a hash that changes every day,
-- so people cannot be recognised across days or identified.
CREATE TABLE IF NOT EXISTS page_views (
  id BIGSERIAL PRIMARY KEY,
  day TEXT NOT NULL,                       -- YYYY-MM-DD (UTC)
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
  path TEXT NOT NULL,                      -- without query string
  kind TEXT NOT NULL DEFAULT 'page',       -- home, opportunity, article, event, listing, page
  slug TEXT NOT NULL DEFAULT '',
  query TEXT NOT NULL DEFAULT '',          -- search words, when the page is a search
  results INTEGER,                         -- number of search results shown
  referrer TEXT NOT NULL DEFAULT '',       -- referring website (domain only)
  country TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '',
  visitor TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_pv_day ON page_views (day);
CREATE INDEX IF NOT EXISTS idx_pv_item ON page_views (kind, slug, day);

CREATE TABLE IF NOT EXISTS site_events (
  id BIGSERIAL PRIMARY KEY,
  day TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
  name TEXT NOT NULL,                      -- read, apply, share, calendar, reminder, popup_shown, popup_joined, popup_dismissed
  kind TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL DEFAULT '',
  value TEXT NOT NULL DEFAULT '',          -- e.g. the network for "share"
  visitor TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_ev_day ON site_events (day, name);
CREATE INDEX IF NOT EXISTS idx_ev_item ON site_events (name, kind, slug);

-- "Email me when it reopens" for closed opportunities. Deleted once people are notified.
CREATE TABLE IF NOT EXISTS reopen_alerts (
  id SERIAL PRIMARY KEY,
  opportunity_id INTEGER NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  consent_version TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
  UNIQUE (opportunity_id, email)
);
CREATE INDEX IF NOT EXISTS idx_alert_opp ON reopen_alerts (opportunity_id);

-- ── Version 4: SEO redirects (e.g. old WordPress addresses) and a log of broken links ──
CREATE TABLE IF NOT EXISTS redirects (
  id SERIAL PRIMARY KEY,
  from_path TEXT NOT NULL UNIQUE,          -- e.g. /2024/05/old-post (lower case, no trailing slash)
  to_path TEXT NOT NULL,                   -- e.g. /articles/new-post or a full https:// address
  hits INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
);

-- Addresses that were requested but do not exist (no personal data), to fix with redirects.
CREATE TABLE IF NOT EXISTS broken_links (
  path TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 1,
  referrer TEXT NOT NULL DEFAULT '',
  last_seen TEXT NOT NULL DEFAULT to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
);

-- ── Version 5: what the person achieved, shown with their story ──
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS achievement TEXT NOT NULL DEFAULT '';

-- Supabase exposes tables in "public" through its REST API using the publishable key.
-- Row Level Security with no policies blocks that API completely; the website's own
-- server connection (the table owner) is unaffected. Never add public policies here.
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE reopen_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE broken_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE schema_meta ENABLE ROW LEVEL SECURITY;

INSERT INTO schema_meta (id, version) VALUES (1, 5)
  ON CONFLICT (id) DO UPDATE SET version = EXCLUDED.version;

COMMIT;
