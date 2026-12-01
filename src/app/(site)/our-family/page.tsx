import type { Metadata } from "next";
import Link from "next/link";
import { Container, Kicker } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { GROUP_TITLES, IJCRIC, PARENT, SISTER_SITES, withUtm, type Group } from "@/lib/network";
import { SITE_URL } from "@/lib/format";

export const metadata: Metadata = {
  title: "Our Family of Services — Optimistic Concept Services",
  description: "Optimistic Scholar is part of Optimistic Concept Services, alongside the IJCRIC journal, research support, training, media, travel and more.",
  alternates: { canonical: "/our-family" },
};

const GROUPS: Group[] = ["academic", "services", "family"];

export default function OurFamilyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${PARENT.url}#org`, name: PARENT.name, alternateName: PARENT.short, url: PARENT.url },
      { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: "Optimistic Scholar", url: SITE_URL, parentOrganization: { "@id": `${PARENT.url}#org` } },
      {
        "@type": "Periodical", name: IJCRIC.name, alternateName: IJCRIC.short, url: IJCRIC.journalUrl,
        publisher: { "@type": "Organization", name: "Optimistic Concept Publishers", parentOrganization: { "@id": `${PARENT.url}#org` } },
      },
      {
        "@type": "ItemList", name: "Optimistic Concept Services family",
        itemListElement: SISTER_SITES.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: s.url })),
      },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Our family", item: `${SITE_URL}/our-family` },
      ] },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="border-b border-line bg-soft">
        <Container className="py-12 sm:py-16">
          <Kicker>Our family</Kicker>
          <h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl">Part of Optimistic Concept Services</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">
            Optimistic Scholar is one of several services from{" "}
            <a href={withUtm(PARENT.url, "family_intro")} target="_blank" rel="noopener" data-track="partner" data-track-value="ocs" className="font-semibold text-navy underline underline-offset-4">{PARENT.name}</a>
            {" "}— {PARENT.description.charAt(0).toLowerCase() + PARENT.description.slice(1)}
          </p>
        </Container>
      </section>

      <Container className="py-12">
        {/* Featured: the journal is the natural next step for many of our readers. */}
        <section className="reveal grid gap-8 overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-[1.2fr_1fr]">
          <div className="p-7 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">Publish your research</p>
            <h2 className="mt-2 text-3xl leading-tight">{IJCRIC.short}: {IJCRIC.name}</h2>
            <p className="mt-4 text-ink-2">
              A peer-reviewed journal published by Optimistic Concept Publishers in collaboration with {IJCRIC.partner}. It welcomes research papers, case studies,
              literature reviews and book reviews in {IJCRIC.areas}, and is published {IJCRIC.schedule}.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={withUtm(IJCRIC.journalUrl, "family_feature")} target="_blank" rel="noopener" data-track="partner" data-track-value="ijcric" className="btn btn-red">
                Visit the journal <Icon name="external" size={16} />
              </a>
              <a href={withUtm(IJCRIC.infoUrl, "family_feature")} target="_blank" rel="noopener" data-track="partner" data-track-value="ijcric-info" className="btn btn-outline">About IJCRIC</a>
            </div>
          </div>
          <div className="thumb-placeholder relative hidden place-items-center bg-soft lg:grid">
            <Icon name="book" size={96} weight="duotone" className="relative text-navy/70" />
          </div>
        </section>

        {GROUPS.map((g) => {
          const items = SISTER_SITES.filter((s) => s.group === g && s.key !== "ijcric");
          if (!items.length) return null;
          return (
            <section key={g} className="reveal mt-14">
              <h2 className="text-2xl">{GROUP_TITLES[g].title}</h2>
              <p className="mt-1 text-ink-2">{GROUP_TITLES[g].intro}</p>
              <ul className="reveal-stagger mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {items.map((s) => (
                  <li key={s.key} className="group relative flex flex-col rounded-xl border border-line bg-surface p-6 transition-colors hover:border-navy/30">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-soft text-navy"><Icon name={s.icon} size={22} weight="duotone" /></span>
                    <h3 className="mt-4 font-sans text-lg font-semibold text-ink">{s.name}{s.short && s.short !== s.name ? <span className="text-ink-3"> ({s.short})</span> : null}</h3>
                    <p className="mt-2 flex-1 text-ink-2">{s.description}</p>
                    <a href={withUtm(s.url, "family_page")} target="_blank" rel="noopener" data-track="partner" data-track-value={s.key}
                      className="mt-5 inline-flex items-center gap-1.5 font-semibold text-navy after:absolute after:inset-0 group-hover:text-red">
                      {s.cta} <Icon name="external" size={15} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <p className="mt-14 border-t border-line pt-8 text-ink-2">
          Want to work with any of our services? <Link href="/contact?topic=partnership" className="font-semibold text-navy underline underline-offset-4">Get in touch</Link>.
        </p>
      </Container>
    </>
  );
}
