import type { Metadata } from "next";
import Link from "next/link";
import { closedOpportunities } from "@/lib/data";
import { FUNDING, LEVELS, OPPORTUNITY_TYPES, label } from "@/lib/labels";
import { formatDate, nextRoundEstimate } from "@/lib/format";
import { Breadcrumbs, Container, EmptyState, Kicker } from "@/components/ui";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

const BASE: Metadata = {
  title: "Closed Opportunities — Get Reopen Alerts",
  description: "Scholarships, fellowships and grants whose deadlines have passed. See when the next round is likely to open and get an email or calendar reminder.",
  alternates: { canonical: "/opportunities/closed" },
};

// Empty until deadlines pass: keep it out of Google until then.
export async function generateMetadata(): Promise<Metadata> {
  return (await closedOpportunities()).length ? BASE : { ...BASE, robots: { index: false, follow: true } };
}

export default async function ClosedOpportunitiesPage() {
  const items = await closedOpportunities();
  return (
    <>
      <section className="border-b border-line bg-soft">
        <Container className="py-12 sm:py-16">
          <Breadcrumbs items={[{ href: "/opportunities", label: "Opportunities" }]} />
          <Kicker>Closed opportunities</Kicker>
          <h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl">Missed a deadline? Be first for the next round</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">
            These opportunities have closed, but most run every year. Open one to get an email the moment it reopens, or a calendar reminder for when the next round is likely to start.
          </p>
          <Link href="/opportunities" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-navy hover:text-red">See what is open now <Icon name="arrow" size={16} /></Link>
        </Container>
      </section>
      <Container className="py-10">
        {items.length === 0 ? (
          <EmptyState title="Nothing has closed yet" body="Closed opportunities appear here once their deadlines pass." />
        ) : (
          <ul className="reveal-stagger divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {items.map((o) => (
              <li key={o.id} className="group relative grid gap-3 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{label(OPPORTUNITY_TYPES, o.type)} · {label(FUNDING, o.funding)}{o.level !== "any" ? ` · ${label(LEVELS, o.level)}` : ""}</p>
                  <h2 className="mt-1 font-sans text-lg font-semibold text-ink">
                    <Link href={`/opportunities/${o.slug}#reopen`} className="after:absolute after:inset-0 group-hover:underline">{o.title}</Link>
                  </h2>
                  <p className="text-sm text-ink-2">{[o.provider, o.country].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="text-sm sm:text-right">
                  <p className="text-ink-3">Closed {formatDate(o.deadline)}</p>
                  <p className="font-medium text-ink">Next round: around {formatDate(nextRoundEstimate(o.deadline!), { month: "short", year: "numeric" })}</p>
                  <p className="mt-1 inline-flex items-center gap-1 font-semibold text-navy">Get a reopen alert <Icon name="arrow" size={15} /></p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 text-sm text-ink-3">“Next round” dates are estimates based on the last deadline. Always check the official page.</p>
      </Container>
    </>
  );
}
