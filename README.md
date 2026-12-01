# Optimistic Scholar

Verified scholarships, research opportunities, guides and events — one
Next.js app with a built-in admin panel.

## What's inside

| Area | Pages |
| --- | --- |
| Public site | Home, Opportunities (search + filters), opportunity detail, Guides & Research (search, categories), article detail, Events, event detail, Scholar stories, Suggest something (`/submit`), Newsletter, About (incl. "How we verify"), Contact, Privacy & cookies, Terms, Disclaimer, 404 |
| Machine-readable | sitemap.xml, robots.txt, feed.xml (RSS), llms.txt + llms-full.txt (AI knowledge files), ads.txt, social preview images, calendar (.ics) files |
| Admin (`/admin`) | Dashboard, opportunities / articles / events editor with formatting toolbar, preview and live SEO check, testimonials (with visitor stories to review), submissions inbox ("Create draft"), contact messages, newsletter subscribers with CSV export |

Stack: Next.js 16 · React 19 · Tailwind CSS 4 · Framer Motion · Postgres
([Supabase](https://supabase.com) in production, [PGlite](https://pglite.dev)
locally — a Postgres engine that runs inside Node, so no install is needed).

## Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local     # then set ADMIN_PASSWORD and SESSION_SECRET
npm run dev                    # http://localhost:3000
```

Generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

With `DATABASE_URL=pglite:` the local database lives in `~/.optimistic-scholar/pg`, outside cloud-synced folders (OneDrive or Dropbox syncing half-written database files corrupts them); `pglite:memory` gives a throwaway one. Point
`DATABASE_URL` at Supabase to work against the real database instead.
Tables are created automatically on first run (every statement is safe to
re-run), with sample content marked "(Sample)". Edit or delete it from
`/admin`, and set `SEED_SAMPLE_DATA=false` in production.

## Database (Supabase)

1. In Supabase → **Connect**, copy the **Session pooler** connection string
   (port 5432 on `*.pooler.supabase.com`). The direct `db.<ref>.supabase.co`
   address is IPv6-only and does not work from Vercel. (The transaction pooler,
   port 6543, stalls parameter-less queries with this driver; the site switches
   such an address to session mode automatically.)
2. Put your database password in place of `[YOUR-PASSWORD]`.
3. Set it as `DATABASE_URL`. That's all — the tables, indexes and security
   rules are created on the first request.

The full schema is also in [`supabase/schema.sql`](supabase/schema.sql), with a
description of every table. You don't need to run it (the site sets itself up),
but you can paste it into Supabase → SQL Editor to create or inspect the
database by hand. It's generated from `src/lib/schema.ts`: after changing that
file, bump `SCHEMA_VERSION` and run `npm run db:schema`.

Row Level Security is switched on for every table with no policies, so
Supabase's public REST API (the publishable key) cannot read or change
anything. Only the website's server connection can. Don't add public policies.

## Writing content

Article and opportunity bodies use simple formatting (the editor's toolbar
inserts it for you, and the Preview tab shows the result):

```
## Heading
- bullet point
1. numbered step
**bold**, *italic*, [link text](https://example.org)
> highlighted note
![image description](https://example.org/photo.jpg)   ← on its own line
---                                                   ← divider
```

## Deploy (Vercel + Supabase)

1. Push this folder to GitHub and import it in Vercel.
2. In Vercel → Settings → Environment Variables set: `NEXT_PUBLIC_SITE_URL`
   (your domain), `DATABASE_URL` (Supabase session pooler string),
   `ADMIN_PASSWORD`, `SESSION_SECRET`, `SEED_SAMPLE_DATA=false`, and optionally
   `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Deploy.

Google AdSense stays off until `NEXT_PUBLIC_ADSENSE_CLIENT` is set (see
`.env.example`); that switches on the ad script, ads.txt, the privacy-policy
advertising section and the extra security-policy hosts.

## SEO

- **Landing pages** for what people search: `/scholarships`, `/fellowships`, `/research-grants`,
  `/academic-jobs`, `/programmes`, each with level (`/scholarships/masters`), funding
  (`/scholarships/fully-funded`) and country (`/scholarships/in-united-kingdom`) pages.
  Empty ones are `noindex` until they have listings. Titles carry the academic year (rolls over each September).
- **Structured data**: Organization, WebSite, CollectionPage/ItemList, BreadcrumbList,
  Article (with image), Event (image, status, location), JobPosting (Google Jobs fields,
  dropped when closed), MonetaryGrant. Stable images at `/og/<type>/<slug>`.
- **Sitemap** lists every page and landing page with real `lastmod`; **robots.txt** blocks
  internal search/sort URLs and `/api/`; Vercel deployment URLs send `noindex`.
- **Redirects**: old WordPress-style addresses (`/post-name/`, `/2024/05/post-name`, `.html`,
  `/category/…`, `/tag/…`, `/feed/`) forward automatically; the admin **Redirects** page adds
  custom ones and lists broken links people actually hit.
- **IndexNow** pings Bing and others on publish (key at `/indexnow.txt`, derived automatically).
- Detail pages are cached (refreshed every 10 minutes and instantly on admin save).
- Add `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_BING_SITE_VERIFICATION` to verify in
  Search Console / Bing Webmaster Tools, then submit `/sitemap.xml`.

## Security

- Admin login is a single password; sessions are signed HTTP-only cookies
  (7 days). Changing `ADMIN_PASSWORD` signs everyone out. Login attempts are
  rate-limited.
- Every admin page and action checks the session on the server.
- All database queries use parameters; content is rendered as text (the
  Markdown renderer never outputs raw HTML), and links must be http(s).
- Public forms have a honeypot, length checks and per-IP rate limits.
- Security headers (CSP, HSTS, no framing, nosniff) are set in `next.config.ts`;
  `/admin` is excluded from search engines.

## Before launch

- Review the Privacy, Terms and Disclaimer pages with someone who knows your
  local rules (e.g. GDPR).
- Replace the sample content and set `SEED_SAMPLE_DATA=false`.
- Newsletter sign-ups are stored, not emailed: export the CSV into your email
  tool (Mailchimp, Brevo…). Contact messages appear in `/admin/messages`.
