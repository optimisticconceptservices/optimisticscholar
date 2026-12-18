import { Fragment } from "react";
import { WhatsAppCallout } from "@/components/WhatsAppCallout";
import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { COLLECTIONS, collectionForType } from "@/lib/collections";
import { AVAILABILITY, distinctCountries, listOpportunities, OPPORTUNITY_SORTS } from "@/lib/data";
import { FUNDING, LEVELS, OPPORTUNITY_TYPES } from "@/lib/labels";
import { Container, EmptyState, OpportunityCard, PageHeader } from "@/components/ui";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scholarships, Fellowships, Grants & Academic Jobs",
  description: "Search verified scholarships, fellowships, research grants, academic jobs and programmes. Filter by type, study level, country and funding.",
  alternates: { canonical: "/opportunities" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) || undefined;
/** The value if it is one of the allowed options, otherwise undefined. */
const pick = (v: string | undefined, options: Record<string, string>) => (v && v in options ? v : undefined);

export default async function OpportunitiesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const f = {
    q: one(sp.q), type: one(sp.type), level: one(sp.level), country: one(sp.country), funding: one(sp.funding),
    // "show=all" is the old link format for "all, including closed".
    status: pick(one(sp.status), AVAILABILITY) ?? (one(sp.show) === "all" ? "all" : "open"),
    sort: pick(one(sp.sort), OPPORTUNITY_SORTS) ?? "deadline",
  };
  // A bare type filter has its own landing page (better for search): /opportunities?type=scholarship → /scholarships
  const onlyType = f.type && Object.keys(sp).every((k) => k === "type");
  const col = onlyType ? collectionForType(f.type!) : undefined;
  if (col) permanentRedirect(COLLECTIONS[col[0]].path);
  const [items, countries] = await Promise.all([listOpportunities(f), distinctCountries()]);
  const filtered = Boolean(f.q || f.type || f.level || f.country || f.funding || f.status !== "open" || f.sort !== "deadline");

  return (
    <>
      <PageHeader kicker="Opportunities" title="Find your next opportunity"
        intro="Scholarships, fellowships, research grants, academic jobs and programmes — each one checked against its official source." />
      <Container className="grid gap-8 py-10 lg:grid-cols-[280px_1fr]">
        <aside>
          <form id="search" method="get" className="scroll-mt-24 space-y-4 rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-24" aria-label="Filter opportunities">
            <p className="font-serif text-lg text-navy">Filter</p>
            <label className="block"><span className="label">Keywords</span>
              <input name="q" type="search" defaultValue={f.q} placeholder="e.g. public health" className="field" /></label>
            <label className="block"><span className="label">Type</span>
              <select name="type" defaultValue={f.type ?? ""} className="field">
                <option value="">All types</option>
                {Object.entries(OPPORTUNITY_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            <label className="block"><span className="label">Level</span>
              <select name="level" defaultValue={f.level ?? ""} className="field">
                <option value="">Any level</option>
                {Object.entries(LEVELS).filter(([v]) => v !== "any").map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            <label className="block"><span className="label">Country</span>
              <select name="country" defaultValue={f.country ?? ""} className="field">
                <option value="">Any country</option>
                {[...new Set(countries.flatMap((c) => c.split(",").map((s) => s.trim())))].sort().map((c) => <option key={c} value={c}>{c}</option>)}
              </select></label>
            <label className="block"><span className="label">Funding</span>
              <select name="funding" defaultValue={f.funding ?? ""} className="field">
                <option value="">Any funding</option>
                {Object.entries(FUNDING).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            <label className="block"><span className="label">Availability</span>
              <select name="status" defaultValue={f.status} className="field">
                {Object.entries(AVAILABILITY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            <label className="block"><span className="label">Sort by</span>
              <select name="sort" defaultValue={f.sort} className="field">
                {Object.entries(OPPORTUNITY_SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn btn-navy flex-1">Apply</button>
              {filtered && <Link href="/opportunities" className="btn btn-outline">Clear</Link>}
            </div>
          </form>
          <Link href="/opportunities/closed" className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-surface p-4 text-sm hover:border-navy/30">
            <span><span className="block font-semibold text-navy">Closed opportunities</span><span className="text-ink-2">Get an alert when they reopen</span></span>
            <Icon name="arrow" size={16} className="text-navy" />
          </Link>
        </aside>
        <section aria-live="polite" data-search-results={f.q ? items.length : undefined}>
          <p className="mb-4 text-sm text-ink-2">{items.length} {items.length === 1 ? "opportunity" : "opportunities"}{filtered ? " match your filters" : ""}</p>
          {items.length
            ? <div className="reveal-stagger grid gap-4 md:grid-cols-2">{items.map((o, i) => (
                <Fragment key={o.id}>
                  <OpportunityCard o={o} />
                  {i === Math.min(3, items.length - 1) && <WhatsAppCallout placement="opportunities" compact className="md:col-span-2" />}
                </Fragment>
              ))}</div>
            : <EmptyState title="Nothing matches those filters" body="Try fewer filters, choose “All, including closed”, or browse closed opportunities and set a reopen alert." />}
        </section>
      </Container>
    </>
  );
}
