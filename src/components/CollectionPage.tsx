import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { distinctCountries, listOpportunities, type Opportunity } from "@/lib/data";
import {
  COLLECTIONS, collectionTitles, countryPhrase, countrySlug, LEVEL_FACETS, parseFacet,
  type CollectionKey, type Facet,
} from "@/lib/collections";
import { formatDate, SITE_NAME, SITE_URL } from "@/lib/format";
import { Breadcrumbs, Container, EmptyState, Kicker, OpportunityCard } from "./ui";
import { Icon } from "./Icon";

type Params = Promise<{ facet?: string[] }>;

/** Loads a collection page's data; null when the URL is not a valid page. */
async function load(key: CollectionKey, params: Params) {
  const c = COLLECTIONS[key];
  const segs = (await params).facet ?? [];
  if (segs.length > 1) return null;
  const countries = [...new Set((await distinctCountries()).flatMap((x) => x.split(",").map((s) => s.trim())).filter(Boolean))].sort();
  const facet = parseFacet(segs[0], countries);
  if (!facet) return null;
  const filters = {
    type: c.type, status: "open",
    ...(facet.kind === "level" ? { level: facet.level } : {}),
    ...(facet.kind === "funded" ? { funding: "fully_funded" } : {}),
    ...(facet.kind === "country" ? { country: facet.country } : {}),
  };
  const [items, allOpen, closed] = await Promise.all([
    listOpportunities(filters),
    listOpportunities({ type: c.type, status: "open" }),
    listOpportunities({ type: c.type, status: "closed" }),
  ]);
  return { c, facet, items, allOpen, closed: closed.slice(0, 6), countries };
}

const pathFor = (key: CollectionKey, f: Facet) => `${COLLECTIONS[key].path}${f.kind === "none" ? "" : `/${f.slug}`}`;

function describe(c: (typeof COLLECTIONS)[CollectionKey], f: Facet, items: Opportunity[]) {
  const { h1 } = collectionTitles(c, f);
  const dated = items.map((o) => o.deadline).filter(Boolean).sort() as string[];
  const range = dated.length ? ` Deadlines from ${formatDate(dated[0])} to ${formatDate(dated[dated.length - 1])}.` : "";
  return items.length
    ? `${items.length} open ${h1.toLowerCase()}, each verified against its official source.${range}`
    : `No ${h1.toLowerCase()} are open right now. See recently closed ones and get an alert when they reopen.`;
}

export async function collectionMetadata(key: CollectionKey, params: Params): Promise<Metadata> {
  const d = await load(key, params);
  if (!d) return { title: "Not found" };
  const { title } = collectionTitles(d.c, d.facet);
  const description = `${describe(d.c, d.facet, d.items)} ${d.c.intro.split(". ")[0]}.`.slice(0, 300);
  const path = pathFor(key, d.facet);
  return {
    title: { absolute: `${title} | ${SITE_NAME}` },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website" },
    // Empty pages stay out of Google until they have something to show (avoids "thin content").
    ...(d.items.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export async function CollectionPage({ k, params }: { k: CollectionKey; params: Params }) {
  const d = await load(k, params);
  if (!d) notFound();
  const { c, facet, items, allOpen, closed, countries } = d;
  const { h1 } = collectionTitles(c, facet);
  const path = pathFor(k, facet);

  // Related pages (internal links), only where something is open.
  const levelLinks = Object.entries(LEVEL_FACETS).map(([slug, l]) => ({
    href: `${c.path}/${slug}`, label: `${l.label}`, n: allOpen.filter((o) => o.level === l.level || o.level === "any").length,
  })).filter((x) => x.n > 0 && !(facet.kind === "level" && facet.slug === x.href.split("/").pop()));
  const funded = allOpen.filter((o) => o.funding === "fully_funded").length;
  const countryLinks = countries.map((name) => ({
    href: `${c.path}/in-${countrySlug(name)}`, label: name, n: allOpen.filter((o) => o.country.split(",").map((s) => s.trim()).includes(name)).length,
  })).filter((x) => x.n > 0 && !(facet.kind === "country" && facet.country === x.label)).sort((a, b) => b.n - a.n).slice(0, 16);

  const crumbs = [{ href: "/opportunities", label: "Opportunities" }, ...(facet.kind === "none" ? [] : [{ href: c.path, label: c.plural }])];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage", "@id": `${SITE_URL}${path}#page`, url: `${SITE_URL}${path}`, name: h1,
        description: describe(c, facet, items), inLanguage: "en", isPartOf: { "@id": `${SITE_URL}/#site` },
        mainEntity: {
          "@type": "ItemList", numberOfItems: items.length,
          itemListElement: items.slice(0, 50).map((o, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/opportunities/${o.slug}`, name: o.title })),
        },
      },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        ...crumbs.map((cr, i) => ({ "@type": "ListItem", position: i + 2, name: cr.label, item: `${SITE_URL}${cr.href}` })),
        { "@type": "ListItem", position: crumbs.length + 2, name: h1, item: `${SITE_URL}${path}` },
      ] },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="border-b border-line bg-soft">
        <Container className="py-12 sm:py-16">
          <Breadcrumbs items={crumbs} />
          <Kicker>{c.plural}</Kicker>
          <h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl">{h1}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{describe(c, facet, items)}</p>
          <p className="mt-3 max-w-2xl text-ink-2">{c.intro}</p>
        </Container>
      </section>

      <Container className="py-10">
        {items.length
          ? <div className="reveal-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">{items.map((o) => <OpportunityCard key={o.id} o={o} />)}</div>
          : <EmptyState title={`No ${h1.toLowerCase()} open right now`} body="New listings are added every week. Join the newsletter or set a reopen alert on a recently closed one below." />}

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-2xl">How to apply for {c.plural.toLowerCase()}</h2>
            <p className="mt-3 text-ink-2">{c.advice}</p>
            <p className="mt-3 text-sm text-ink-2">
              Helpful guides: <Link href="/learning" className="font-semibold text-navy underline underline-offset-4">Learning &amp; application guides</Link>{" · "}
              <Link href="/about#how-we-verify" className="font-semibold text-navy underline underline-offset-4">How we verify listings</Link>
            </p>
          </section>
          {(levelLinks.length > 0 || funded > 0 || countryLinks.length > 0) && (
            <nav aria-label={`More ${c.plural.toLowerCase()}`} className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-2xl">Browse {c.plural.toLowerCase()}</h2>
              {facet.kind !== "none" && <p className="mt-2"><Link href={c.path} className="font-semibold text-navy hover:text-red">All {c.plural.toLowerCase()} ({allOpen.length})</Link></p>}
              {(levelLinks.length > 0 || (funded > 0 && facet.kind !== "funded")) && (
                <>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-3">By level and funding</p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {funded > 0 && facet.kind !== "funded" && <li><Link href={`${c.path}/fully-funded`} className="btn btn-outline btn-sm">Fully funded ({funded})</Link></li>}
                    {levelLinks.map((l) => <li key={l.href}><Link href={l.href} className="btn btn-outline btn-sm">{l.label} ({l.n})</Link></li>)}
                  </ul>
                </>
              )}
              {countryLinks.length > 0 && (
                <>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-3">By country</p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {countryLinks.map((l) => <li key={l.href}><Link href={l.href} className="btn btn-outline btn-sm">{c.plural} in {countryPhrase(l.label)} ({l.n})</Link></li>)}
                  </ul>
                </>
              )}
            </nav>
          )}
        </div>

        {closed.length > 0 && (
          <section className="mt-12">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl">Recently closed {c.plural.toLowerCase()}</h2>
              <Link href="/opportunities/closed" className="inline-flex items-center gap-1 text-sm font-semibold text-navy hover:text-red">All closed opportunities <Icon name="arrow" size={15} /></Link>
            </div>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {closed.map((o) => (
                <li key={o.id} className="relative flex flex-wrap items-center justify-between gap-2 p-4">
                  <Link href={`/opportunities/${o.slug}#reopen`} className="font-medium text-ink after:absolute after:inset-0 hover:underline">{o.title}</Link>
                  <span className="text-sm text-ink-3">Closed {formatDate(o.deadline)} · <span className="font-semibold text-navy">Get a reopen alert</span></span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
