# Optimistic Scholar

Verified scholarships, research opportunities, guides and events — one simple
Next.js app with a built-in admin panel.

## What's inside

| Area | Pages |
| --- | --- |
| Public site | Home, Opportunities (search + filters), opportunity detail, Guides & Research, article detail, Events, event detail, About (incl. "How we verify"), Contact, Privacy, Terms, 404, sitemap.xml, robots.txt |
| Admin (`/admin`) | Dashboard (closing soon, needs re-verifying, unread messages), create/edit/delete opportunities, articles and events, contact messages, newsletter subscribers with CSV export |

Stack: Next.js 16 · React 19 · Tailwind CSS 4 · SQLite/libSQL (a local file in
development, [Turso](https://turso.tech) in production). No other services needed.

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

The database file (`data/scholar.db`) and its tables are created automatically
on first run, with sample content marked "(Sample)". Edit or delete it from
`/admin`, and set `SEED_SAMPLE_DATA=false` in production.

## Writing content

Article and opportunity bodies use simple formatting:

```
## Heading
- bullet point
1. numbered step
**bold**, *italic*, [link text](https://example.org)
> highlighted note
```

## Deploy (Vercel + Turso, both have free tiers)

1. Create a Turso database: `turso db create optimistic-scholar`, then get
   `turso db show --url optimistic-scholar` and `turso db tokens create optimistic-scholar`.
2. Push this folder to GitHub and import it in Vercel.
3. In Vercel → Settings → Environment Variables set: `NEXT_PUBLIC_SITE_URL`
   (your domain), `DATABASE_URL` (the `libsql://` URL), `DATABASE_AUTH_TOKEN`,
   `ADMIN_PASSWORD`, `SESSION_SECRET`, `SEED_SAMPLE_DATA=false`.
4. Deploy. Tables are created on the first request.

Any Node host works too (Railway, Render, a VPS): `npm run build && npm start`.
With a VPS you can keep the local SQLite file — just back up `data/`.

## Security

- Admin login is a single password; sessions are signed HTTP-only cookies
  (7 days). Changing `ADMIN_PASSWORD` signs everyone out. Login attempts are
  rate-limited.
- Every admin page and action checks the session on the server.
- All database queries use parameters; content is rendered as text (the
  Markdown renderer never outputs raw HTML), and links must be http(s).
- Contact and newsletter forms have a honeypot and per-IP rate limits.
- Security headers (CSP, no framing, nosniff) are set in `next.config.ts`;
  `/admin` is excluded from search engines.

## Before launch

- Replace `public/logo.svg` with the final logo.
- Review the Privacy and Terms pages with someone who knows your local rules (e.g. GDPR).
- Replace the sample content.
- Newsletter sign-ups are stored, not emailed: export the CSV into your email
  tool (Mailchimp, Brevo…). Contact messages appear in `/admin/messages`.
