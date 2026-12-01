import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { AD_SLOTS } from "@/lib/ads";
import { itemMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOpportunity, relatedOpportunities } from "@/lib/data";
import { FUNDING, LEVELS, OPPORTUNITY_TYPES, label } from "@/lib/labels";
import { deadlineStatus, deadlineText, formatDate, SITE_URL } from "@/lib/format";
import { Breadcrumbs, Container, OpportunityCard, StatusBadge } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { ReopenPanel } from "@/components/ReopenPanel";
import { ShareButtons } from "@/components/ShareButtons";
import { CalendarButtons } from "@/components/CalendarButtons";
import { deadlineCalItem } from "@/lib/cal-items";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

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
  const closed = deadlineStatus(o.deadline) === "closed";

  const facts: [string, string][] = [
    ["Provider", o.provider], ["Country", o.country], ["Type", label(OPPORTUNITY_TYPES, o.type)],
    ["Level", label(LEVELS, o.level)], ["Funding", label(FUNDING, o.funding)], ["Value", o.amount],
    ["Deadline", deadlineText(o.deadline)],
  ];
  const url = `${SITE_URL}/opportunities/${o.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": o.type === "job" ? "JobPosting" : "MonetaryGrant", name: o.title, ...(o.type === "job" ? { title: o.title, datePosted: o.created_at.slice(0, 10), hiringOrganization: { "@type": "Organization", name: o.provider }, ...(o.deadline ? { validThrough: o.deadline } : {}) } : { funder: { "@type": "Organization", name: o.provider } }), description: o.summary, url },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Opportunities", item: `${SITE_URL}/opportunities` },
        { "@type": "ListItem", position: 3, name: o.title, item: url },
      ] },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="py-10">
        <Breadcrumbs items={[{ href: "/opportunities", label: "Opportunities" }]} />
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

            <dl className="mt-8 grid gap-x-8 gap-y-4 rounded-2xl border border-line bg-muted p-6 sm:grid-cols-2">
              {facts.filter(([, v]) => v).map(([k, v]) => (
                <div key={k}><dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
              ))}
            </dl>

            <div className="mt-10"><Markdown source={o.body} /></div>

            <AdSlot slot={AD_SLOTS.inArticle} />
            <div className="mt-12 rounded-2xl border border-line p-6">
              <p className="font-serif text-xl text-navy">Know someone who should apply?</p>
              <p className="mt-1 text-sm text-ink-2">Share this opportunity with a friend, classmate or colleague.</p>
              <div className="mt-4"><ShareButtons path={`/opportunities/${o.slug}`} title={o.title} label="" /></div>
            </div>
          </article>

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
          </aside>
        </div>

        {related.length > 0 && (
          <section className="reveal mt-16 border-t border-line pt-10">
            <h2 className="mb-6 text-2xl">Similar opportunities</h2>
            <div className="reveal-stagger grid gap-4 md:grid-cols-3">{related.map((r) => <OpportunityCard key={r.id} o={r} />)}</div>
          </section>
        )}
      </Container>
    </>
  );
}
