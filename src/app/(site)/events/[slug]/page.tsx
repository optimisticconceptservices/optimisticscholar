import type { Metadata } from "next";
import { itemMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getEvent } from "@/lib/data";
import { EVENT_KINDS, EVENT_MODES, label } from "@/lib/labels";
import { formatDateTime, SITE_URL } from "@/lib/format";
import { Breadcrumbs, Container } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { ShareButtons } from "@/components/ShareButtons";
import { CalendarButtons } from "@/components/CalendarButtons";
import { eventCalItem } from "@/lib/cal-items";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  if (!e) return { title: "Not found" };
  return itemMetadata(e, { path: `/events/${e.slug}`, description: e.summary, type: "website" });
}

export default async function EventPage({ params }: Props) {
  const e = await getEvent((await params).slug);
  if (!e) notFound();
  const ended = (e.ends_at ?? e.starts_at).slice(0, 10) < new Date().toISOString().slice(0, 10);
  const mode = { online: "OnlineEventAttendanceMode", in_person: "OfflineEventAttendanceMode", hybrid: "MixedEventAttendanceMode" }[e.mode];
  const eventLd = {
    "@type": "Event", name: e.title, description: e.summary, url: `${SITE_URL}/events/${e.slug}`,
    eventStatus: "https://schema.org/EventScheduled",
    startDate: e.starts_at, ...(e.ends_at ? { endDate: e.ends_at } : {}),
    eventAttendanceMode: `https://schema.org/${mode ?? "OnlineEventAttendanceMode"}`,
    location: e.mode === "online" ? { "@type": "VirtualLocation", url: e.registration_url || `${SITE_URL}/events/${e.slug}` } : { "@type": "Place", name: e.location, address: e.location },
    organizer: { "@type": "Organization", name: e.organiser || "Optimistic Scholar" },
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [eventLd, { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Events", item: `${SITE_URL}/events` },
      { "@type": "ListItem", position: 3, name: e.title, item: `${SITE_URL}/events/${e.slug}` },
    ] }],
  };
  const facts: [string, string][] = [
    ["Date", formatDateTime(e.starts_at) + (e.ends_at ? ` – ${formatDateTime(e.ends_at)}` : "")],
    ["Format", `${label(EVENT_KINDS, e.kind)} · ${label(EVENT_MODES, e.mode)}`],
    ["Location", e.location || (e.mode === "online" ? "Online" : "")],
    ["Organiser", e.organiser],
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="py-10">
        <Breadcrumbs items={[{ href: "/events", label: "Events" }]} />
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <article className="min-w-0 max-w-3xl">
            <h1 className="text-4xl leading-tight sm:text-5xl">{e.title}</h1>
            <p className="mt-4 text-lg text-ink-2">{e.summary}</p>
            <div className="mt-8"><Markdown source={e.body} /></div>
            <div className="mt-12 rounded-2xl border border-line p-6">
              <p className="font-serif text-xl text-navy">Bring a colleague along</p>
              <div className="mt-4"><ShareButtons path={`/events/${e.slug}`} title={e.title} label="" /></div>
            </div>
          </article>
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <dl className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
              {facts.filter(([, v]) => v).map(([k, v]) => (
                <div key={k}><dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
              ))}
              {ended
                ? <p className="rounded-xl bg-soft p-3 text-sm text-ink-2">This event has ended.</p>
                : e.registration_url && <a href={e.registration_url} target="_blank" rel="noopener noreferrer" className="btn btn-red w-full" data-track="apply" data-track-value="register">Register <Icon name="external" size={17} /></a>}
              {!ended && <div className="border-t border-line pt-4"><CalendarButtons item={eventCalItem(e)} icsHref={`/events/${e.slug}/calendar.ics`} /></div>}
              <div className="border-t border-line pt-4"><ShareButtons path={`/events/${e.slug}`} title={e.title} label="Share" compact /></div>
            </dl>
          </aside>
        </div>
      </Container>
    </>
  );
}
