import type { Metadata } from "next";
import Link from "next/link";
import { partnerFor } from "@/lib/partners";
import { listEvents, type EventItem, upcomingEvents } from "@/lib/data";
import { EVENT_KINDS, EVENT_MODES, label } from "@/lib/labels";
import { formatDate, formatDateTime } from "@/lib/format";
import { Container, EmptyState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const BASE: Metadata = {
  title: "Academic Events, Webinars & Conferences",
  description: "Upcoming webinars, workshops and conferences for students and researchers. Filter by online or in person, and sort by date.",
  alternates: { canonical: "/events" },
};

// An empty page is thin content: keep it out of Google until it has entries.
export async function generateMetadata(): Promise<Metadata> {
  return (await upcomingEvents(1)).length ? BASE : { ...BASE, robots: { index: false, follow: true } };
}

function EventRow({ e }: { e: EventItem }) {
  const partner = partnerFor(e.organiser);
  return (
    <li className="relative flex gap-5 p-5 sm:items-center">
      <time dateTime={e.starts_at} className="w-16 shrink-0 rounded-xl bg-soft py-2 text-center">
        <span className="block text-xs font-semibold uppercase text-red">{formatDate(e.starts_at, { month: "short" })}</span>
        <span className="block font-serif text-2xl text-navy">{formatDate(e.starts_at, { day: "numeric" })}</span>
      </time>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{label(EVENT_KINDS, e.kind)} · {label(EVENT_MODES, e.mode)}</p>
        <h2 className="mt-1 font-sans text-lg font-semibold text-ink"><Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 hover:underline">{e.title}</Link></h2>
        <p className="text-sm text-ink-2">{formatDateTime(e.starts_at)}{e.location && ` · ${e.location}`}{e.fee && ` · ${e.fee}`}</p>
      </div>
      {partner && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={partner.logo} alt={`${partner.name}`} title={`Partner event by ${partner.name}`} width={48} height={48} className="ml-auto h-12 w-12 shrink-0 rounded-xl bg-white p-1 ring-1 ring-line" />
      )}
    </li>
  );
}

type SP = Promise<{ when?: string; mode?: string; sort?: string }>;

export default async function EventsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const when = sp.when === "past" ? "past" : "upcoming";
  const mode = sp.mode && sp.mode in EVENT_MODES ? sp.mode : "";
  const sort = sp.sort === "latest" || sp.sort === "soonest" ? sp.sort : when === "past" ? "latest" : "soonest";
  const items = await listEvents({ when, mode, sort });
  const tab = (w: string, text: string) => {
    const params = new URLSearchParams({ ...(w === "past" ? { when: w } : {}), ...(mode ? { mode } : {}) }).toString();
    return (
      <Link href={`/events${params ? `?${params}` : ""}`} aria-current={when === w ? "page" : undefined}
        className={`rounded-full px-4 py-2 text-sm font-medium ${when === w ? "bg-navy text-white" : "text-ink-2 hover:text-navy"}`}>{text}</Link>
    );
  };

  return (
    <>
      <PageHeader kicker="Events" title="Webinars, workshops & conferences" intro="Learn from experts and meet other scholars — online and in person." />
      <Container className="py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Upcoming or past" className="flex gap-1 rounded-full border border-line bg-surface p-1">
            {tab("upcoming", "Upcoming")}{tab("past", "Past events")}
          </nav>
          <form method="get" className="flex flex-wrap items-center gap-2" aria-label="Filter events">
            {when === "past" && <input type="hidden" name="when" value="past" />}
            <label className="flex items-center gap-2 text-sm"><span className="text-ink-2">Format</span>
              <select name="mode" defaultValue={mode} className="field h-10 w-auto py-0">
                <option value="">Any</option>
                {Object.entries(EVENT_MODES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            <label className="flex items-center gap-2 text-sm"><span className="text-ink-2">Sort</span>
              <select name="sort" defaultValue={sort} className="field h-10 w-auto py-0">
                <option value="soonest">Date: earliest first</option>
                <option value="latest">Date: latest first</option>
              </select></label>
            <button className="btn btn-outline btn-sm h-10">Apply</button>
          </form>
        </div>
        <h2 className="sr-only">{when === "past" ? "Past events" : "Upcoming events"}</h2>
        {items.length
          ? <ol className="reveal-stagger divide-y divide-line rounded-2xl border border-line bg-surface">{items.map((e) => <EventRow key={e.id} e={e} />)}</ol>
          : <EmptyState title={when === "past" ? "No past events" : "No upcoming events"} body={when === "past" ? undefined : "Join the newsletter to hear about the next one."} />}
      </Container>
    </>
  );
}
