import type { Metadata } from "next";
import Link from "next/link";
import { pastEvents, upcomingEvents, type EventItem } from "@/lib/data";
import { EVENT_KINDS, EVENT_MODES, label } from "@/lib/labels";
import { formatDate, formatDateTime } from "@/lib/format";
import { Container, EmptyState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Academic Events, Webinars & Conferences",
  description: "Upcoming webinars, workshops and conferences for students and researchers.",
  alternates: { canonical: "/events" },
};

function EventRow({ e }: { e: EventItem }) {
  return (
    <li className="relative flex gap-5 p-5 sm:items-center">
      <time dateTime={e.starts_at} className="w-16 shrink-0 rounded-xl bg-soft py-2 text-center">
        <span className="block text-xs font-semibold uppercase text-red">{formatDate(e.starts_at, { month: "short" })}</span>
        <span className="block font-serif text-2xl text-navy">{formatDate(e.starts_at, { day: "numeric" })}</span>
      </time>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{label(EVENT_KINDS, e.kind)} · {label(EVENT_MODES, e.mode)}</p>
        <h2 className="mt-1 font-sans text-lg font-semibold text-ink"><Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 hover:underline">{e.title}</Link></h2>
        <p className="text-sm text-ink-2">{formatDateTime(e.starts_at)}{e.location && ` · ${e.location}`}</p>
      </div>
    </li>
  );
}

export default async function EventsPage() {
  const [upcoming, past] = await Promise.all([upcomingEvents(), pastEvents()]);
  return (
    <>
      <PageHeader kicker="Events" title="Webinars, workshops & conferences" intro="Learn from experts and meet other scholars — online and in person." />
      <Container className="py-10">
        <h2 className="sr-only">Upcoming events</h2>
        {upcoming.length
          ? <ol className="divide-y divide-line rounded-2xl border border-line bg-surface">{upcoming.map((e) => <EventRow key={e.id} e={e} />)}</ol>
          : <EmptyState title="No upcoming events" body="Subscribe to our newsletter to hear about the next one." />}
        {past.length > 0 && (
          <section className="reveal mt-14">
            <h2 className="mb-4 text-2xl">Past events</h2>
            <ol className="divide-y divide-line rounded-2xl border border-line bg-surface opacity-80">{past.map((e) => <EventRow key={e.id} e={e} />)}</ol>
          </section>
        )}
      </Container>
    </>
  );
}
