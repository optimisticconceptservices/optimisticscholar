import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { AD_SLOTS } from "@/lib/ads";
import { itemMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOpportunity, guideFor, relatedOpportunities } from "@/lib/data";
import { FUNDING, LEVELS, OPPORTUNITY_TYPES, label } from "@/lib/labels";
import { deadlineStatus, deadlineText, formatDate, SITE_NAME, SITE_URL } from "@/lib/format";
import { Breadcrumbs, Container, OpportunityCard, StatusBadge } from "@/components/ui";
import { WhatsAppCallout } from "@/components/WhatsAppCallout";
import { Markdown } from "@/components/Markdown";
import { ReopenPanel } from "@/components/ReopenPanel";
import { COLLECTIONS, collectionForType, countryPhrase, countrySlug, LEVEL_FACETS } from "@/lib/collections";
import { markdownToText } from "@/lib/seo";
import { ShareButtons } from "@/components/ShareButtons";
import { CalendarButtons } from "@/components/CalendarButtons";
import { deadlineCalItem } from "@/lib/cal-items";
import { Icon } from "@/components/Icon";

// Cached and served instantly; rebuilt at most every 10 minutes, and immediately
// whenever the admin saves (revalidatePath). Pages are generated on first visit,
// so the build never needs the database.
export const revalidate = 600;
export async function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const o = await getOpportunity((await params).slug);
  if (!o) return { title: "Not found" };
  return itemMetadata(o, { path: `/opportunities/${o.slug}`, description: o.summary });
}

export default async function OpportunityPage({ params }: Props) {
  const o = await getOpportunity((await params).slug);
  if (!o) notFound();
  const related = await relatedOpportunities(o);
  const guide = await guideFor(o.slug);
  const closed = deadlineStatus(o.deadline) === "closed";

  const facts: [string, string][] = [
    ["Provider", o.provider], ["Country", o.country], ["Type", label(OPPORTUNITY_TYPES, o.type)],
    ["Level", label(LEVELS, o.level)], ["Funding", label(FUNDING, o.funding)], ["Value", o.amount],
    ["Deadline", deadlineText(o.deadline)],
  ];
  const url = `${SITE_URL}/opportunities/${o.slug}`;
  const col = collectionForType(o.type);
  const colPath = col ? COLLECTIONS[col[0]].path : "/opportunities";
  const colName = col ? COLLECTIONS[col[0]].plural : "Opportunities";
  const plain = `${o.summary}

${markdownToText(o.body)}`.trim();
  const country = o.country.split(",")[0]?.trim();
  const isJob = o.type === "job";
  const main = isJob
    ? (closed ? null : {
        // Google Jobs: required title, description, datePosted, hiringOrganization, jobLocation; validThrough when known.
        "@type": "JobPosting", title: o.title, description: plain, datePosted: o.created_at.slice(0, 10),
        ...(o.deadline ? { validThrough: `${o.deadline}T23:59:59Z` } : {}),
        hiringOrganization: { "@type": "Organization", name: o.provider || SITE_NAME, ...(o.official_url ? { sameAs: o.official_url } : {}) },
        ...(country ? { jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressCountry: country } } } : {}),
        directApply: false, url,
      })
    : {
        "@type": "MonetaryGrant", name: o.title, description: plain.slice(0, 5000), url,
        ...(o.provider ? { funder: { "@type": "Organization", name: o.provider, ...(o.official_url ? { url: o.official_url } : {}) } } : {}),
        ...(o.official_url ? { sameAs: o.official_url } : {}),
        ...(o.amount ? { amount: { "@type": "MonetaryAmount", description: o.amount } } : {}),
      };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...(main ? [main] : []),
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Opportunities", item: `${SITE_URL}/opportunities` },
        ...(col ? [{ "@type": "ListItem", position: 3, name: colName, item: `${SITE_URL}${colPath}` }] : []),
        { "@type": "ListItem", position: col ? 4 : 3, name: o.title, item: url },
      ] },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="py-10">
        <Breadcrumbs items={[{ href: "/opportunities", label: "Opportunities" }, ...(col ? [{ href: colPath, label: colName }] : [])]} />
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <article className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge deadline={o.deadline} />
              {o.verified_on && <span className="inline-flex items-center gap-1 rounded-full bg-ok/10 px-2.5 py-1 text-xs font-semibold text-ok"><Icon name="check" size={14} weight="fill" />Verified {formatDate(o.verified_on)}</span>}
            </div>
            <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">{o.title}</h1>
            <p className="mt-4 text-lg text-ink-2">{o.summary}</p>
            {o.official_url && !closed && (
              <a href={o.official_url} target="_blank" rel="noopener noreferrer" className="btn btn-red mt-6 w-full sm:w-auto lg:hidden" data-track="apply">Apply on official site <Icon name="external" size={17} /></a>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/opportunities/${o.slug}/graphic/wide`} alt={`${o.title}. ${o.country || "Worldwide"}. Deadline: ${o.deadline ? formatDate(o.deadline) : "rolling"}.`} width={1200} height={630}
              fetchPriority="high" className="mt-8 aspect-[1200/630] w-full rounded-2xl border border-line bg-[#0a1c5c]" />

            <dl className="mt-8 grid gap-x-8 gap-y-4 rounded-2xl border border-line bg-muted p-6 sm:grid-cols-2">
              {facts.filter(([, v]) => v).map(([k, v]) => (
                <div key={k}><dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
              ))}
            </dl>

            {guide && (
              <Link href={`/articles/${guide.slug}`} data-track="guide" data-track-value={o.slug}
                className="group mt-6 flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 hover:border-navy/40">
                {guide.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={guide.image_url} alt="" width={128} height={72} loading="lazy" className="hidden aspect-video w-32 shrink-0 rounded-lg object-cover sm:block" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-ink-2">Before you apply, read our step-by-step help</span>
                  <span className="mt-0.5 block font-semibold text-navy group-hover:underline">{guide.title}</span>
                </span>
                <Icon name="arrow" size={18} className="shrink-0 text-navy" />
              </Link>
            )}

            <div className="mt-10"><Markdown source={o.body} /></div>
            <WhatsAppCallout placement="opportunity" className="mt-10" />

            <AdSlot slot={AD_SLOTS.inArticle} />
            <div className="mt-12 rounded-2xl border border-line p-6">
              <p className="font-serif text-xl text-navy">Know someone who should apply?</p>
              <p className="mt-1 text-sm text-ink-2">Share this opportunity with a friend, classmate or colleague.</p>
              <div className="mt-4"><ShareButtons path={`/opportunities/${o.slug}`} title={o.title} label="" /></div>
              {!closed && (
                <div className="mt-6 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/opportunities/${o.slug}/graphic/square`} alt={`Graphic for ${o.title}`} width={160} height={160} loading="lazy"
                    className="h-40 w-40 shrink-0 rounded-xl border border-line object-cover" />
                  <div>
                    <p className="font-semibold text-ink">Share it as a picture</p>
                    <p className="mt-1 text-sm text-ink-2">Ready-made graphics with the deadline, for your status, group chats and social media.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={`/opportunities/${o.slug}/graphic/square`} download={`${o.slug}-post.jpg`} className="btn btn-outline btn-sm" data-track="graphic" data-track-value="square"><Icon name="download" size={16} />Post (square)</a>
                      <a href={`/opportunities/${o.slug}/graphic/story`} download={`${o.slug}-status.jpg`} className="btn btn-outline btn-sm" data-track="graphic" data-track-value="story"><Icon name="download" size={16} />Status (tall)</a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </article>

          {/* Phones and tablets: Apply stays on screen while reading. */}
          {o.official_url && !closed && (
            <div className="apply-bar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
              <div className="mx-auto flex max-w-3xl items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink-3">Deadline</p>
                  <p className="truncate text-sm font-semibold text-ink">{deadlineText(o.deadline)}</p>
                </div>
                <a href={o.official_url} target="_blank" rel="noopener noreferrer" className="btn btn-red h-11 shrink-0 px-5" data-track="apply" data-track-value="mobile-bar">Apply now <Icon name="external" size={16} /></a>
              </div>
            </div>
          )}

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
              {closed ? <ReopenPanel o={o} /> : (
                <>
                  <p className="text-sm text-ink-3">Deadline</p>
                  <p className="font-semibold">{deadlineText(o.deadline)}</p>
                  {o.official_url && <a href={o.official_url} target="_blank" rel="noopener noreferrer" className="btn btn-red mt-4 w-full" data-track="apply">Apply on official site <Icon name="external" size={17} /></a>}
                </>
              )}
              {o.official_url && <a href={o.official_url} target="_blank" rel="noopener noreferrer" className="mt-3 block text-center text-sm text-navy underline" data-track="apply" data-track-value="official-page">View official page</a>}
              {o.deadline && !closed && (
                <div className="mt-5 border-t border-line pt-5">
                  <CalendarButtons item={deadlineCalItem(o)} icsHref={`/opportunities/${o.slug}/reminder.ics`} label="Remind me before the deadline" />
                </div>
              )}
              <div className="mt-5 border-t border-line pt-5"><ShareButtons path={`/opportunities/${o.slug}`} title={o.title} label="Share" compact /></div>
            </div>
            <p className="mt-4 px-1 text-xs leading-relaxed text-ink-3">
              We check every listing against its official source, but details can change. Always confirm on the provider&apos;s website.{" "}
              <Link href="/contact?topic=correction" className="underline">Report an error</Link>.
            </p>
            <Link href="/share-your-story" data-track="story_prompt" data-track-value={o.slug}
              className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-ink-2 hover:border-navy/40 hover:text-navy">
              <Icon name="trophy" size={20} weight="duotone" className="shrink-0 text-navy" />
              <span>Won this, or did it help you? <strong className="text-navy">Share your story</strong></span>
            </Link>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="reveal mt-16 border-t border-line pt-10">
            <h2 className="mb-6 text-2xl">Similar opportunities</h2>
            <div className="reveal-stagger grid gap-4 md:grid-cols-3">{related.map((r) => <OpportunityCard key={r.id} o={r} />)}</div>
          </section>
        )}
        {col && (
          <nav aria-label="Related pages" className="mt-10 flex flex-wrap gap-2 text-sm">
            <Link href={colPath} className="btn btn-outline btn-sm">All {colName.toLowerCase()}</Link>
            {country && <Link href={`${colPath}/in-${countrySlug(country)}`} className="btn btn-outline btn-sm">{colName} in {countryPhrase(country)}</Link>}
            {o.funding === "fully_funded" && <Link href={`${colPath}/fully-funded`} className="btn btn-outline btn-sm">Fully funded {colName.toLowerCase()}</Link>}
            {Object.entries(LEVEL_FACETS).filter(([, l]) => l.level === o.level).map(([slug, l]) => (
              <Link key={slug} href={`${colPath}/${slug}`} className="btn btn-outline btn-sm">{l.label} {colName.toLowerCase()}</Link>
            ))}
          </nav>
        )}
      </Container>
    </>
  );
}
