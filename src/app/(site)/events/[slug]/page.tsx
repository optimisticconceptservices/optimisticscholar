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
import { partnerFor, partnerWhatsApp, type PartnerBrand } from "@/lib/partners";

// Cached and served instantly; rebuilt at most every 10 minutes, and immediately
// whenever the admin saves (revalidatePath). Pages are generated on first visit,
// so the build never needs the database.
export const revalidate = 600;
export async function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  if (!e) return { title: "Not found" };
  return itemMetadata(e, { path: `/events/${e.slug}`, description: e.summary, type: "website" });
}

const CURRENCY: Record<string, string> = { "₦": "NGN", "$": "USD", "€": "EUR", "£": "GBP", NGN: "NGN", USD: "USD", EUR: "EUR", GBP: "GBP" };
/** "Free" → price 0; "₦100,000" → 100000 NGN; anything else adds nothing. */
function feeOffer(fee: string) {
  if (/^\s*free\s*$/i.test(fee)) return { price: 0, priceCurrency: "USD" };
  const m = /^\s*(₦|\$|€|£|NGN|USD|EUR|GBP)\s*([\d,]+(?:\.\d+)?)/i.exec(fee);
  return m ? { price: Number(m[2]!.replace(/,/g, "")), priceCurrency: CURRENCY[m[1]!.toUpperCase()] ?? CURRENCY[m[1]!] } : {};
}

export default async function EventPage({ params }: Props) {
  const e = await getEvent((await params).slug);
  if (!e) notFound();
  const partner = partnerFor(e.organiser);
  const ended = (e.listed_until || e.ends_at || e.starts_at).slice(0, 10) < new Date().toISOString().slice(0, 10);
  const chat = partner && !ended ? partnerWhatsApp(partner, e.title) : "";
  const mode = { online: "OnlineEventAttendanceMode", in_person: "OfflineEventAttendanceMode", hybrid: "MixedEventAttendanceMode" }[e.mode];
  const eventLd = {
    "@type": "Event", name: e.title, description: e.summary, url: `${SITE_URL}/events/${e.slug}`,
    eventStatus: "https://schema.org/EventScheduled",
    image: [`${SITE_URL}/og/events/${e.slug}`, ...(partner ? [`${SITE_URL}${partner.logo}`] : [])],
    startDate: e.starts_at, ...(e.ends_at ? { endDate: e.ends_at } : {}),
    eventAttendanceMode: `https://schema.org/${mode ?? "OnlineEventAttendanceMode"}`,
    // Online → VirtualLocation; in person → Place; hybrid → both (as Google's event guidelines describe).
    location: (() => {
      const online = { "@type": "VirtualLocation", url: e.registration_url || `${SITE_URL}/events/${e.slug}` };
      const place = { "@type": "Place", name: e.location || "Venue to be confirmed", address: { "@type": "PostalAddress", addressLocality: e.location.split(",")[0]?.trim() || e.location, addressCountry: e.location.split(",").at(-1)?.trim() || "" } };
      return e.mode === "online" ? online : e.mode === "hybrid" ? [place, online] : place;
    })(),
    organizer: partner
      ? { "@type": "Organization", name: partner.name, url: partner.url, logo: `${SITE_URL}${partner.logo}`, ...(partner.whatsapp ? { telephone: `+${partner.whatsapp}` } : {}) }
      : { "@type": "Organization", name: e.organiser || "Optimistic Scholar", url: e.organiser && e.organiser !== "Optimistic Scholar" ? (e.registration_url || SITE_URL) : SITE_URL },
    ...(e.registration_url ? { offers: { "@type": "Offer", url: e.registration_url, availability: "https://schema.org/InStock", validFrom: e.created_at.slice(0, 10), ...(e.listed_until ? { validThrough: e.listed_until.slice(0, 10) } : {}), ...feeOffer(e.fee) } } : {}),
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
    ["Fee", e.fee],
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="py-10">
        <Breadcrumbs items={[{ href: "/events", label: "Events" }]} />
        {partner && <PartnerHero e={e} p={partner} ended={ended} />}
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <article className="min-w-0 max-w-3xl">
            {!partner && <>
              <h1 className="text-4xl leading-tight sm:text-5xl">{e.title}</h1>
              <p className="mt-4 text-lg text-ink-2">{e.summary}</p>
            </>}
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
                : e.registration_url && <a href={e.registration_url} target="_blank" rel="noopener noreferrer" className="btn btn-red w-full" data-track="apply" data-track-value="register"
                    style={partner ? { background: partner.colors.accent } : undefined}>{partner ? `Apply on ${partner.name}` : "Register"} <Icon name="external" size={17} /></a>}
              {chat && <a href={chat} target="_blank" rel="noopener noreferrer" data-track="apply" data-track-value="partner-whatsapp"
                className="btn w-full bg-[#1a9e4b] text-white hover:bg-[#168a41]"><Icon name="whatsapp" size={18} weight="fill" />Ask on WhatsApp</a>}
              {!ended && <div className="border-t border-line pt-4"><CalendarButtons item={eventCalItem(e)} icsHref={`/events/${e.slug}/calendar.ics`} /></div>}
              <div className="border-t border-line pt-4"><ShareButtons path={`/events/${e.slug}`} title={e.title} label="Share" compact /></div>
            </dl>
          </aside>
        </div>
      </Container>
    </>
  );
}

/** Event header in the partner's own brand: logo, colours, fonts and voice. */
function PartnerHero({ e, p, ended }: { e: NonNullable<Awaited<ReturnType<typeof getEvent>>>; p: PartnerBrand; ended: boolean }) {
  const c = p.colors;
  const starts = formatDateTime(e.starts_at);
  return (
    <section className="relative mb-10 overflow-hidden rounded-3xl border p-6 sm:p-10"
      style={{ background: `radial-gradient(120% 90% at 100% 0%, ${c.accent}33 0%, transparent 55%), ${c.bg}`, borderColor: c.line, color: c.text, fontFamily: p.fonts.body }}>
      <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full" style={{ background: c.accent, opacity: 0.18 }} />
      <div className="relative flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.logo} alt={`${p.name} logo`} width={72} height={72} className="h-[72px] w-[72px] rounded-2xl bg-white p-1.5" />
        <div>
          <p className="text-lg font-bold">{p.name}</p>
          <span className="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{ fontFamily: p.fonts.mono, color: c.highlight, background: `${c.highlight}14`, border: `1px solid ${c.highlight}40` }}>
            <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: c.highlight }} />Partner event
          </span>
        </div>
      </div>
      <p className="relative mt-8 text-sm font-semibold uppercase tracking-[0.18em]" style={{ fontFamily: p.fonts.mono, color: c.accentBright }}>
        {label(EVENT_KINDS, e.kind)} · {label(EVENT_MODES, e.mode)}
      </p>
      <h1 className="relative mt-3 max-w-3xl font-sans text-3xl font-extrabold leading-tight sm:text-5xl" style={{ color: c.text, fontFamily: p.fonts.body }}>{e.title}</h1>
      <p className="relative mt-4 max-w-2xl text-lg" style={{ color: c.muted }}>{e.summary}</p>
      <div className="relative mt-6 flex flex-wrap gap-2 text-sm" style={{ fontFamily: p.fonts.mono }}>
        <span className="rounded-lg px-3 py-1.5" style={{ background: c.panel, border: `1px solid ${c.line}` }}>Starts {starts}</span>
        {e.fee && <span className="rounded-lg px-3 py-1.5 font-semibold" style={{ background: `${c.accent}26`, border: `1px solid ${c.accent}66` }}>{e.fee}</span>}
        <span className="rounded-lg px-3 py-1.5" style={{ background: c.panel, border: `1px solid ${c.line}` }}>{label(EVENT_MODES, e.mode)}</span>
      </div>
      {!ended && e.registration_url && (
        <a href={e.registration_url} target="_blank" rel="noopener noreferrer" data-track="apply" data-track-value="partner-register"
          className="relative mt-8 inline-flex items-center gap-2 rounded-xl px-6 py-3 font-semibold text-white transition-opacity hover:opacity-90"
          style={{ background: c.accent }}>Secure your spot <Icon name="external" size={17} /></a>
      )}
      {!ended && p.whatsapp && (
        <a href={partnerWhatsApp(p, e.title)} target="_blank" rel="noopener noreferrer" data-track="apply" data-track-value="partner-whatsapp"
          className="relative ml-0 mt-3 inline-flex items-center gap-2 rounded-xl border px-6 py-3 font-semibold transition-colors hover:bg-white/5 sm:ml-3"
          style={{ borderColor: "#25D366", color: "#25D366" }}><Icon name="whatsapp" size={18} weight="fill" />Chat on WhatsApp</a>
      )}
      <p className="relative mt-6 text-xs" style={{ color: c.muted }}>Run by {p.name}. Admission and payment are handled by {p.name}, not by Optimistic Scholar.</p>
    </section>
  );
}
