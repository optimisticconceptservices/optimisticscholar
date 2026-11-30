import type { Metadata } from "next";
import Link from "next/link";
import { distinctCountries, listOpportunities } from "@/lib/data";
import { FUNDING, LEVELS, OPPORTUNITY_TYPES } from "@/lib/labels";
import { Container, EmptyState, OpportunityCard, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scholarships, Fellowships, Grants & Academic Jobs",
  description: "Search verified scholarships, fellowships, research grants, academic jobs and programmes. Filter by type, study level, country and funding.",
  alternates: { canonical: "/opportunities" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) || undefined;

export default async function OpportunitiesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const f = {
    q: one(sp.q), type: one(sp.type), level: one(sp.level), country: one(sp.country), funding: one(sp.funding),
    show: one(sp.show) === "all" ? ("all" as const) : ("open" as const),
  };
  const [items, countries] = await Promise.all([listOpportunities(f), distinctCountries()]);
  const filtered = Boolean(f.q || f.type || f.level || f.country || f.funding || f.show === "all");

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
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="show" value="all" defaultChecked={f.show === "all"} className="h-4 w-4 accent-navy" />
              Include closed opportunities
            </label>
            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn btn-navy flex-1">Apply</button>
              {filtered && <Link href="/opportunities" className="btn btn-outline">Clear</Link>}
            </div>
          </form>
        </aside>
        <section aria-live="polite">
          <p className="mb-4 text-sm text-ink-2">{items.length} {items.length === 1 ? "opportunity" : "opportunities"}{filtered ? " match your filters" : ""}</p>
          {items.length
            ? <div className="reveal-stagger grid gap-4 md:grid-cols-2">{items.map((o) => <OpportunityCard key={o.id} o={o} />)}</div>
            : <EmptyState title="Nothing matches those filters" body="Try fewer filters, or include closed opportunities." />}
        </section>
      </Container>
    </>
  );
}
