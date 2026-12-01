import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import {
  countries, dailySeries, devices, eventBreakdown, overview, purgeOldAnalytics, referrers, searches,
  signupSources, topArticles, topOpportunities, topPages,
} from "@/lib/analytics";
import { formatDate } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { DailyViewsChart } from "./BarChart";

export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90] as const;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const countryName = (code: string) => {
  if (!code) return "Unknown";
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { return code; }
};

function Delta({ now, before }: { now: number; before: number }) {
  if (!before && !now) return <span className="text-ink-3">no data yet</span>;
  if (!before) return <span className="text-ink-3">new this period</span>;
  const d = Math.round(((now - before) / before) * 100);
  if (d === 0) return <span className="text-ink-3">same as before</span>;
  return (
    <span className={`inline-flex items-center gap-1 ${d > 0 ? "text-ok" : "text-bad"}`}>
      <Icon name="up" size={13} weight="bold" className={d < 0 ? "rotate-180" : ""} />{Math.abs(d)}% vs previous
    </span>
  );
}

function Tile({ label, value, children }: { label: string; value: number | string; children?: ReactNode }) {
  return (
    <li className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm text-ink-2">{label}</p>
      <p className="mt-1 font-serif text-3xl tabular-nums text-navy">{typeof value === "number" ? value.toLocaleString() : value}</p>
      {children && <p className="mt-1 text-xs">{children}</p>}
    </li>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-sans text-base font-semibold text-ink">{title}</h2>
      {note && <p className="mt-0.5 text-xs text-ink-3">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Ranked list with a proportion bar behind each row. */
function Ranked({ rows, empty }: { rows: { label: ReactNode; value: number; extra?: ReactNode }[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-ink-3">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-1.5 text-sm">
      {rows.map((r, i) => (
        <li key={i} className="relative overflow-hidden rounded-md px-2.5 py-1.5">
          <span aria-hidden className="absolute inset-y-0 left-0 rounded-md bg-navy/[0.07] dark:bg-white/[0.06]" style={{ width: `${(r.value / max) * 100}%` }} />
          <span className="relative flex items-center justify-between gap-3">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums text-ink-2">{r.extra}{r.extra ? " · " : ""}<strong className="text-ink">{r.value.toLocaleString()}</strong></span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const wanted = (await searchParams).days;
  const days = RANGES.find((r) => String(r) === wanted) ?? 30;
  await purgeOldAnalytics();
  const [o, series, pages, opps, arts, refs, ctry, dev, srch, shares, cal, sources] = await Promise.all([
    overview(days), dailySeries(days), topPages(days), topOpportunities(days), topArticles(days),
    referrers(days), countries(days), devices(days), searches(days), eventBreakdown("share", days),
    eventBreakdown("calendar", days), signupSources(days),
  ]);
  const partners = await eventBreakdown("partner", days);
  const ev = o.cur.ev;
  const shown = ev.popup_shown ?? 0, joined = ev.popup_joined ?? 0;
  const totalViews = Math.max(1, o.cur.views);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Analytics</h1>
          <p className="mt-1 text-sm text-ink-2">Privacy-friendly: no cookies, no IP addresses stored, and visitors using “Do Not Track” are not counted. Your own visits while signed in are excluded.</p>
        </div>
        <nav aria-label="Date range" className="flex gap-1 rounded-full border border-line bg-surface p-1">
          {RANGES.map((r) => (
            <Link key={r} href={`/admin/analytics?days=${r}`} aria-current={r === days ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${r === days ? "bg-navy text-white" : "text-ink-2 hover:text-navy"}`}>Last {r} days</Link>
          ))}
        </nav>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile label="Page views" value={o.cur.views}><Delta now={o.cur.views} before={o.prev.views} /></Tile>
        <Tile label="Visitors" value={o.cur.visitors}><Delta now={o.cur.visitors} before={o.prev.visitors} /></Tile>
        <Tile label="Article reads" value={ev.read ?? 0}><Delta now={ev.read ?? 0} before={o.prev.ev.read ?? 0} /></Tile>
        <Tile label="Apply clicks" value={ev.apply ?? 0}><Delta now={ev.apply ?? 0} before={o.prev.ev.apply ?? 0} /></Tile>
        <Tile label="New subscribers" value={o.subscribers}><Delta now={o.subscribers} before={o.prevSubscribers} /></Tile>
        <Tile label="Reopen alerts set" value={o.alerts}><span className="text-ink-3">people waiting on closed listings</span></Tile>
      </ul>

      <div className="mt-6">
        <Panel title="Page views per day" note={`${formatDate(series[0]!.day)} – ${formatDate(series[series.length - 1]!.day)}. Hover a bar for the day's visitors.`}>
          <DailyViewsChart data={series} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Top opportunities" note="Views, then clicks on “Apply” / official page. Waiting = reopen alerts.">
          <Ranked empty="No opportunity views yet." rows={opps.map((x) => ({
            label: <Link href={`/opportunities/${x.slug}`} target="_blank" className="hover:underline">{x.title}</Link>,
            value: x.views,
            extra: <>{x.applies} apply ({pct(x.applies, x.views)}%){x.waiting ? ` · ${x.waiting} waiting` : ""}</>,
          }))} />
        </Panel>
        <Panel title="Top articles" note="Views, then genuine reads (reached the end after 15+ seconds).">
          <Ranked empty="No article views yet." rows={arts.map((x) => ({
            label: <Link href={`/articles/${x.slug}`} target="_blank" className="hover:underline">{x.title}</Link>,
            value: x.views,
            extra: <>{x.reads} read ({pct(x.reads, x.views)}%)</>,
          }))} />
        </Panel>
        <Panel title="Top pages">
          <Ranked empty="No views yet." rows={pages.map((p) => ({ label: <code className="text-[0.85em]">{p.path}</code>, value: p.views }))} />
        </Panel>
        <Panel title="Where visitors come from" note="Referring websites; “Direct” includes typed links, apps and bookmarks.">
          <Ranked empty="No visits yet." rows={refs.map((r) => ({ label: r.label || "Direct / none", value: r.views, extra: `${pct(r.views, totalViews)}%` }))} />
        </Panel>
        <Panel title="Countries">
          <Ranked empty="No visits yet." rows={ctry.map((c) => ({ label: countryName(c.label), value: c.views, extra: `${pct(c.views, totalViews)}%` }))} />
        </Panel>
        <Panel title="Devices and sign-ups">
          <Ranked empty="No visits yet." rows={dev.map((d) => ({ label: d.label ? d.label[0]!.toUpperCase() + d.label.slice(1) : "Unknown", value: d.views, extra: `${pct(d.views, totalViews)}%` }))} />
          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-ink-3">New subscribers by form</p>
          <Ranked empty="No new subscribers in this period." rows={sources.map((s) => ({ label: s.source, value: s.c }))} />
        </Panel>
        <Panel title="What people search for" note="Searches on Opportunities and Guides. Zero-result searches show content people want that you don't have yet.">
          {srch.length ? (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink-3"><tr><th className="pb-2">Search</th><th className="pb-2 text-right">Times</th><th className="pb-2 text-right">Results</th></tr></thead>
              <tbody className="divide-y divide-line">
                {srch.map((s) => (
                  <tr key={s.query}>
                    <td className="py-1.5">“{s.query}”</td>
                    <td className="py-1.5 text-right tabular-nums">{s.times}</td>
                    <td className="py-1.5 text-right tabular-nums">{s.results === 0 ? <span className="inline-flex items-center gap-1 font-semibold text-bad"><Icon name="close" size={13} weight="bold" />none</span> : s.results ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-sm text-ink-3">No searches yet.</p>}
        </Panel>
        <Panel title="Engagement">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-ink-3">Join pop-up</dt><dd className="mt-0.5 font-semibold text-ink">{joined} joined of {shown} shown{shown ? ` (${pct(joined, shown)}%)` : ""}</dd></div>
            <div><dt className="text-ink-3">Reminders</dt><dd className="mt-0.5 font-semibold text-ink">{(ev.reminder ?? 0).toLocaleString()} reopen sign-ups, {(ev.calendar ?? 0).toLocaleString()} calendar adds</dd></div>
          </dl>
          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-ink-3">Shares by network</p>
          <Ranked empty="No shares yet." rows={shares.map((s) => ({ label: s.value || "Other", value: s.c }))} />
          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-ink-3">Visitors sent to sister sites</p>
          <Ranked empty="No clicks to sister sites yet." rows={partners.map((s) => ({ label: s.value.toUpperCase(), value: s.c }))} />
          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-ink-3">Calendar adds</p>
          <Ranked empty="No calendar adds yet." rows={cal.map((s) => ({ label: s.value || "Other", value: s.c }))} />
        </Panel>
      </div>
    </>
  );
}
