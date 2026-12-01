import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query, run } from "@/lib/db";
import { overview } from "@/lib/analytics";
import { daysUntil, formatDate } from "@/lib/format";

export default async function Dashboard() {
  await requireAdmin();
  const today = new Date().toISOString().slice(0, 10);
  // Data retention (privacy policy): contact messages and suggestions are kept for 24 months.
  const cutoff = to24MonthsAgo();
  await Promise.all([
    run("DELETE FROM messages WHERE created_at < ?", [cutoff]),
    run("DELETE FROM submissions WHERE created_at < ?", [cutoff]),
  ]);
  const [counts, soon, stale, messages] = await Promise.all([
    query<{ k: string; n: number }>(`
      SELECT 'opportunities' AS k, COUNT(*)::int AS n FROM opportunities WHERE published = 1 AND (deadline IS NULL OR deadline >= ?1)
      UNION ALL SELECT 'drafts', ((SELECT COUNT(*)::int FROM opportunities WHERE published = 0) + (SELECT COUNT(*)::int FROM articles WHERE published = 0) + (SELECT COUNT(*)::int FROM events WHERE published = 0))::int
      UNION ALL SELECT 'articles', COUNT(*)::int FROM articles WHERE published = 1
      UNION ALL SELECT 'events', COUNT(*)::int FROM events WHERE published = 1 AND starts_at >= ?1
      UNION ALL SELECT 'subscribers', COUNT(*)::int FROM subscribers`, [today]),
    query<{ id: number; title: string; deadline: string }>(
      "SELECT id, title, deadline FROM opportunities WHERE published = 1 AND deadline >= ? ORDER BY deadline LIMIT 5", [today]),
    query<{ id: number; title: string; verified_on: string | null }>(
      "SELECT id, title, verified_on FROM opportunities WHERE published = 1 AND (deadline IS NULL OR deadline >= ?) AND (verified_on IS NULL OR verified_on < to_char(?::date - 90, 'YYYY-MM-DD')) ORDER BY verified_on LIMIT 5", [today, today]),
    query<{ id: number; name: string; topic: string; created_at: string }>(
      "SELECT id, name, topic, created_at FROM messages WHERE is_read = 0 ORDER BY created_at DESC LIMIT 5"),
  ]);
  const c = Object.fromEntries(counts.map((r) => [r.k, Number(r.n)]));
  const [week, reopened] = await Promise.all([
    overview(7),
    query<{ id: number; title: string; waiting: number; deadline: string | null }>(
      `SELECT o.id, o.title, o.deadline, COUNT(r.id)::int AS waiting FROM reopen_alerts r JOIN opportunities o ON o.id = r.opportunity_id
       GROUP BY o.id, o.title, o.deadline ORDER BY (o.deadline >= ?) DESC, waiting DESC LIMIT 5`, [today]),
  ]);
  const TILES: [string, string, string][] = [
    ["Open opportunities", String(c.opportunities ?? 0), "/admin/opportunities"],
    ["Published articles", String(c.articles ?? 0), "/admin/articles"],
    ["Upcoming events", String(c.events ?? 0), "/admin/events"],
    ["Subscribers", String(c.subscribers ?? 0), "/admin/subscribers"],
    ["Drafts", String(c.drafts ?? 0), "/admin/opportunities"],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl">Dashboard</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/opportunities/new" className="btn btn-red btn-sm">+ Opportunity</Link>
          <Link href="/admin/articles/new" className="btn btn-outline btn-sm">+ Article</Link>
          <Link href="/admin/events/new" className="btn btn-outline btn-sm">+ Event</Link>
        </div>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {TILES.map(([l, n, href]) => (
          <li key={l}><Link href={href} className="block rounded-2xl border border-line bg-surface p-5 hover:border-navy/30">
            <p className="text-sm text-ink-2">{l}</p><p className="mt-1 font-serif text-3xl text-navy">{n}</p></Link></li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4">
        <p className="text-sm text-ink-2">
          <strong className="text-ink">Last 7 days:</strong> {week.cur.views.toLocaleString()} page views · {week.cur.visitors.toLocaleString()} visitors ·{" "}
          {(week.cur.ev.read ?? 0).toLocaleString()} article reads · {(week.cur.ev.apply ?? 0).toLocaleString()} apply clicks · {week.subscribers.toLocaleString()} new subscribers
        </p>
        <Link href="/admin/analytics" className="btn btn-outline btn-sm">Open analytics</Link>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
        <Panel title="Closing soonest" empty="No upcoming deadlines.">
          {soon.map((o) => <Row key={o.id} href={`/admin/opportunities/${o.id}`} title={o.title} meta={`${formatDate(o.deadline)} · ${daysUntil(o.deadline)} days`} />)}
        </Panel>
        <Panel title="Needs re-verifying (90+ days)" empty="Everything is recently verified.">
          {stale.map((o) => <Row key={o.id} href={`/admin/opportunities/${o.id}`} title={o.title} meta={o.verified_on ? `Last checked ${formatDate(o.verified_on)}` : "Never verified"} />)}
        </Panel>
        <Panel title="Waiting for reopening" empty="Nobody has asked for a reopen alert yet.">
          {reopened.map((r) => <Row key={r.id} href={`/admin/opportunities/${r.id}`} title={r.title}
            meta={`${r.waiting} waiting · ${r.deadline && r.deadline >= today ? "reopened — notify them" : "still closed"}`} />)}
        </Panel>
        <Panel title="Unread messages" empty="No unread messages.">
          {messages.map((m) => <Row key={m.id} href="/admin/messages" title={m.name} meta={`${m.topic} · ${formatDate(m.created_at)}`} />)}
        </Panel>
      </div>
    </>
  );
}

function Panel({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-sans text-base font-semibold text-ink">{title}</h2>
      {children.length ? <ul className="mt-3 divide-y divide-line">{children}</ul> : <p className="mt-3 text-sm text-ink-3">{empty}</p>}
    </section>
  );
}

function Row({ href, title, meta }: { href: string; title: string; meta: string }) {
  return (
    <li><Link href={href} className="block py-2.5 hover:text-navy"><span className="block truncate text-sm font-medium">{title}</span><span className="text-xs text-ink-3">{meta}</span></Link></li>
  );
}

/** "YYYY-MM-DD HH:MM:SS" for 24 months ago (UTC), comparable with stored timestamps. */
function to24MonthsAgo() {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - 24);
  return d.toISOString().slice(0, 19).replace("T", " ");
}
