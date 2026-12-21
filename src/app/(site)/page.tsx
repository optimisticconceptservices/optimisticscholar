import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { distinctCountries, featuredOpportunities, latestArticles, listTestimonials, upcomingEvents } from "@/lib/data";
import { ARTICLE_CATEGORIES, LEVELS, OPPORTUNITY_TYPES, label } from "@/lib/labels";
import { formatDate, SITE_NAME, SITE_URL } from "@/lib/format";
import { EmptyState, StatusBadge } from "@/components/ui";
import { NewsletterForm } from "@/components/Forms";
import { COMMUNITY_CHANNELS, MEMBER_BENEFITS } from "@/lib/community";
import { CONTACT, PARENT } from "@/lib/network";
import { partnerFor } from "@/lib/partners";
import { FadeIn } from "@/components/Motion";
import { Icon, type IconName } from "@/components/Icon";
import { Avatar, Thumb } from "@/components/Thumb";
import { flagThumb } from "@/lib/country-art";
import hero from "../../../public/images/hero.webp";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export const dynamic = "force-dynamic";

const CATEGORIES: { label: string; short: string; href: string; icon: IconName; mobile: boolean }[] = [
  { label: "Scholarships & Fellowships", short: "Scholarships", href: "/scholarships", icon: "trophy", mobile: true },
  { label: "Research Grants", short: "Research", href: "/research-grants", icon: "microscope", mobile: true },
  { label: "Academic Careers", short: "Careers", href: "/academic-jobs", icon: "briefcase", mobile: true },
  { label: "Conferences & Events", short: "Events", href: "/events", icon: "calendar", mobile: true },
  { label: "Research & Publishing", short: "Publishing", href: "/research", icon: "book", mobile: false },
  { label: "Learning Resources", short: "Learning", href: "/learning", icon: "users", mobile: false },
];

const minutes = (body: string) => Math.max(1, Math.round(body.split(/\s+/).length / 200));

function ColumnHeading({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="min-w-0 border-l-4 border-red pl-3 text-[1.3rem] leading-tight xl:whitespace-nowrap">{title}</h2>
      <Link href={href} className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-navy hover:text-red">
        <span className="sm:hidden">View all</span><span className="hidden sm:inline">{link}</span> <Icon name="arrow" size={14} />
      </Link>
    </div>
  );
}

export default async function Home() {
  const [featured, articles, events, testimonials, countries] = await Promise.all([
    featuredOpportunities(3), latestArticles(3), upcomingEvents(3), listTestimonials(3), distinctCountries(),
  ]);
  const [lead, ...more] = articles;
  const destinations = [...new Set(countries.flatMap((c) => c.split(",").map((s) => s.trim())))].sort();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/logo.png`,
        description: "Verified scholarships, research grants, academic jobs, events and practical guides for students and researchers worldwide.",
        parentOrganization: { "@type": "Organization", name: PARENT.name, url: PARENT.url },
        email: CONTACT.email,
        contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: `${SITE_URL}/contact`, email: CONTACT.email, telephone: CONTACT.support.tel, availableLanguage: ["English"] },
        address: CONTACT.offices.map((o) => ({ "@type": "PostalAddress", streetAddress: o.street, addressLocality: o.locality, addressRegion: o.region, addressCountry: o.countryCode })),
        ...(COMMUNITY_CHANNELS.length ? { sameAs: COMMUNITY_CHANNELS.map((c) => c.href) } : {}) },
      { "@type": "WebSite", "@id": `${SITE_URL}/#site`, name: SITE_NAME, url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` },
        potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/opportunities?q={query}`, "query-input": "required name=query" } },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-soft">
        <Image src={hero} alt="" priority placeholder="blur" sizes="100vw"
          className="absolute inset-0 h-full w-full object-cover object-[70%_center] md:object-right" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-surface/10 md:via-surface/75 md:to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface/70 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-8 sm:pb-28 sm:pt-20 lg:pb-32 lg:pt-24">
          <FadeIn>
          <p className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-navy">
            <span aria-hidden className="h-0.5 w-9 bg-red" />Global academic platform
          </p>
          </FadeIn>
          <FadeIn delay={0.08} y={24}>
          <h1 className="max-w-[60rem] text-[2.7rem] leading-[1.04] sm:text-6xl lg:text-[4.1rem]">
            Advancing Knowledge.<br /><span className="text-red">Connecting Opportunity.</span>
          </h1>
          </FadeIn>
          <FadeIn delay={0.18}>
          <p className="mt-6 max-w-[32rem] text-lg leading-relaxed text-ink">
            A global platform for students, researchers, academics and institutions seeking knowledge and opportunities.
          </p>
          </FadeIn>
          <FadeIn delay={0.28} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/opportunities" className="btn btn-red h-12 px-7">Explore Opportunities <Icon name="arrow" size={18} /></Link>
            <Link href="/articles" className="btn btn-outline h-12 border-navy/40 px-7"><Icon name="book" size={18} /> Discover Knowledge</Link>
          </FadeIn>
        </div>
      </section>

      {/* ── Search bar (overlaps the hero) ───────────────── */}
      <FadeIn delay={0.4} className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:-mt-14 sm:px-8">
        <form action="/opportunities" method="get" role="search" aria-label="Search opportunities"
          className="flex items-center gap-2 rounded-full border border-line bg-surface p-2 pl-5 shadow-[var(--shadow-pop)] lg:gap-0">
          <Icon name="search" className="text-navy" />
          <label className="min-w-0 flex-1 lg:flex-[1.6]">
            <span className="sr-only">Keywords</span>
            <input name="q" type="search" placeholder="Search for scholarships, grants or jobs…"
              className="h-11 w-full bg-transparent px-2 text-[0.95rem] outline-none placeholder:text-ink-3" />
          </label>
          {([
            ["type", "Opportunity Type", "cap", Object.entries(OPPORTUNITY_TYPES)],
            ["level", "Study Level", "globe", Object.entries(LEVELS).filter(([v]) => v !== "any")],
            ["country", "Destination", "pin", destinations.map((d) => [d, d])],
          ] as [string, string, IconName, string[][]][]).map(([name, text, icon, opts]) => (
            <label key={name} className="hidden h-11 flex-1 items-center gap-2 border-l border-line px-4 text-sm font-medium text-navy lg:flex">
              <Icon name={icon} size={18} />
              <span className="sr-only">{text}</span>
              <select name={name} className="w-full cursor-pointer bg-transparent outline-none">
                <option value="">{text}</option>
                {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          ))}
          <Link href="/opportunities#search" aria-label="More filters" className="grid h-11 w-11 place-items-center rounded-full text-navy hover:bg-soft lg:hidden">
            <Icon name="sliders" />
          </Link>
          <button type="submit" className="btn btn-navy hidden h-11 px-7 sm:inline-flex lg:ml-2">Search <Icon name="arrow" size={16} /></button>
        </form>
      </FadeIn>

      {/* ── Categories ───────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-8">
        <h2 className="sr-only">Browse by category</h2>
        <ul className="reveal-stagger grid grid-cols-4 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <li key={c.label} className={c.mobile ? "" : "hidden sm:block"}>
              <Link href={c.href}
                className="flex h-full flex-col items-center justify-center gap-2.5 rounded-xl border border-line bg-surface px-1 py-4 text-center text-[0.72rem] font-semibold leading-tight text-navy shadow-[var(--shadow-card)] transition-colors hover:border-red/40 sm:px-3 sm:py-6 sm:text-sm">
                <Icon name={c.icon} size={30} stroke={1.5} />
                <span className="sm:hidden">{c.short}</span>
                <span className="hidden sm:inline">{c.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* ── Three columns ────────────────────────────────── */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-8 lg:grid-cols-2 xl:grid-cols-[1.35fr_1.05fr_0.9fr] xl:gap-0 xl:divide-x xl:divide-line">
        {/* Featured opportunities */}
        <section className="reveal xl:pr-7">
          <ColumnHeading title="Featured Opportunities" href="/opportunities" link="View all opportunities" />
          {featured.length ? (
            <ul className="space-y-4">
              {featured.map((o) => (
                <li key={o.id} className="group relative flex gap-4 rounded-xl border border-line bg-surface p-3 shadow-[var(--shadow-card)] transition hover:border-navy/30">
                  <Thumb src={o.image_url || flagThumb(o.country)} className="h-[88px] w-[104px] shrink-0 rounded-lg sm:w-[130px]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[1.02rem] leading-snug">
                        <Link href={`/opportunities/${o.slug}`} className="after:absolute after:inset-0 group-hover:underline">{o.title}</Link>
                      </h3>
                      <span className="hidden sm:block"><StatusBadge deadline={o.deadline} /></span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-ink-2"><Icon name="pin" size={13} />{[o.provider, o.country].filter(Boolean).join(" • ")}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink-2">
                      <span className="flex items-center gap-3">
                        {o.level !== "any" && <span className="flex items-center gap-1"><Icon name="cap" size={13} />{label(LEVELS, o.level)}</span>}
                        <span className="flex items-center gap-1"><Icon name="calendar" size={13} />{o.deadline ? `Deadline: ${formatDate(o.deadline)}` : "Rolling deadline"}</span>
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-navy">View Details <Icon name="arrow" size={13} /></span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="New opportunities coming soon" />}
        </section>

        {/* Research & ideas */}
        <section className="reveal xl:px-7">
          <ColumnHeading title="Research & Ideas" href="/articles" link="All articles" />
          {lead ? (
            <>
              <article className="group relative grid grid-cols-[112px_1fr] gap-4">
                <Thumb src={lead.image_url} icon="book" className="h-[118px] w-full rounded-lg" />
                <div className="min-w-0">
                  <span className="rounded-full bg-red px-2.5 py-0.5 text-[0.68rem] font-semibold text-white">{label(ARTICLE_CATEGORIES, lead.category)}</span>
                  <h3 className="mt-2 text-[1.05rem] leading-snug"><Link href={`/articles/${lead.slug}`} className="after:absolute after:inset-0 group-hover:underline">{lead.title}</Link></h3>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-2">{lead.excerpt}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] text-ink-3">
                    <span className="flex items-center gap-1 whitespace-nowrap"><Icon name="user" size={12} />{lead.author}</span>
                    <span className="flex items-center gap-1 whitespace-nowrap"><Icon name="clock" size={12} />{minutes(lead.body)} min read</span>
                  </p>
                </div>
              </article>
              <ul className="mt-4 space-y-4">
                {more.map((a) => (
                  <li key={a.id} className="group relative grid grid-cols-[112px_1fr] items-center gap-4">
                    <Thumb src={a.image_url} icon="book" className="h-[64px] w-full rounded-lg" />
                    <div className="min-w-0">
                      <h3 className="text-[0.95rem] leading-snug"><Link href={`/articles/${a.slug}`} className="after:absolute after:inset-0 group-hover:underline">{a.title}</Link></h3>
                      <p className="mt-1 text-[0.7rem] text-ink-3">{formatDate(a.published_on)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : <EmptyState title="Articles coming soon" />}
        </section>

        {/* Upcoming events */}
        <section className="reveal lg:col-span-2 xl:col-span-1 xl:pl-7">
          <ColumnHeading title="Upcoming Events" href="/events" link="View all calendar" />
          {events.length ? (
            <ul className="space-y-3">
              {events.map((e) => (
                <li key={e.id} className="group relative flex items-center gap-4 rounded-xl border border-line bg-surface p-3 shadow-[var(--shadow-card)] hover:border-navy/30">
                  <time dateTime={e.starts_at} className="w-14 shrink-0 border-r border-line pr-3 text-center">
                    <span className="block text-[0.65rem] font-bold uppercase text-ink-2">{formatDate(e.starts_at, { month: "short" })}</span>
                    <span className="block font-serif text-2xl leading-tight text-navy">{formatDate(e.starts_at, { day: "numeric" })}</span>
                  </time>
                  <div className="min-w-0">
                    <h3 className="font-sans text-sm font-semibold leading-snug text-ink"><Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 group-hover:underline">{e.title}</Link></h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-ink-2"><Icon name="pin" size={12} />{e.mode === "online" ? "Online" : e.location || "TBC"}{e.fee ? <> · {e.fee}</> : null}</p>
                  </div>
                  {(() => { const p = partnerFor(e.organiser); return p ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.logo} alt={`${p.name} logo`} title={`Partner event by ${p.name}`} width={44} height={44} className="ml-auto h-11 w-11 shrink-0 rounded-lg bg-white p-1 ring-1 ring-line" />
                  ) : null; })()}
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No upcoming events yet" />}
        </section>
      </div>

      {/* ── Community ────────────────────────────────────── */}
      <section id="community" className="scroll-mt-24 border-y border-line bg-soft">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div className="reveal">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">Community</p>
            <h2 className="mt-2 text-3xl leading-tight sm:text-[2.1rem]">Join the Optimistic Scholar community</h2>
            <p className="mt-3 max-w-xl text-ink-2">Students, researchers and academics who get new opportunities and guides first. Free, and you can leave any time.</p>
            <ul className="mt-5 space-y-2.5">
              {MEMBER_BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-ink"><Icon name="check" size={20} weight="fill" className="mt-0.5 text-ok" />{b}</li>
              ))}
            </ul>
            <div className="mt-6 max-w-xl"><NewsletterForm source="home" button="Join the community" /></div>
            {COMMUNITY_CHANNELS.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-sm font-medium text-ink-2">Also on</span>
                {COMMUNITY_CHANNELS.map((c) => (
                  <a key={c.name} href={c.href} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm"><Icon name={c.icon} size={16} weight="fill" />{c.name}</a>
                ))}
              </div>
            )}
          </div>

          <div className="reveal">
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-serif text-xl text-navy">Scholar stories</p>
              <Link href="/testimonials" className="text-sm font-semibold text-navy hover:text-red">Read all stories</Link>
            </div>
            {testimonials.length > 0 ? (
              <ul className="mt-4 space-y-4">
                {testimonials.map((t) => (
                  <li key={t.id}>
                    <figure className="flex gap-4 rounded-xl border border-line bg-surface p-5">
                      <Avatar name={t.title} src={t.photo_url} />
                      <div>
                        <blockquote className="leading-relaxed text-ink">&ldquo;{t.quote}&rdquo;</blockquote>
                        <figcaption className="mt-2 text-sm"><span className="font-semibold text-navy">{t.title}</span><span className="text-ink-3"> · {t.role}</span>{t.achievement && <span className="mt-0.5 flex items-center gap-1 font-medium text-ok"><Icon name="medal" size={14} />{t.achievement}</span>}</figcaption>
                      </div>
                    </figure>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 text-ink-2">Stories from our community will appear here.</p>}
            <p className="mt-4 text-sm text-ink-2">Did we help you? <Link href="/share-your-story" className="font-semibold text-navy underline underline-offset-4">Share your story</Link></p>
          </div>
        </div>
      </section>

      {/* ── Partner banner ───────────────────────────────── */}
      <section className="reveal relative overflow-hidden bg-navy text-white">
        <Image src={hero} alt="" sizes="100vw" className="absolute inset-0 h-full w-full object-cover object-top opacity-[0.12] mix-blend-luminosity" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-5 px-4 py-9 sm:px-8 md:flex-row md:items-center">
          <Icon name="handshake" size={52} stroke={1.3} className="text-white" />
          <div className="flex-1">
            <h2 className="text-2xl text-white">Partner with Optimistic Scholar</h2>
            <p className="mt-1 text-sm text-white/80">Collaborate with us to advance academic excellence worldwide.</p>
          </div>
          <Link href="/contact?topic=partnership" className="btn btn-sm h-10 border border-white/70 px-5 text-white hover:bg-white hover:text-navy">
            Explore Partnerships <Icon name="arrow" size={15} />
          </Link>
        </div>
      </section>

    </>
  );
}

