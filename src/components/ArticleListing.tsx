import { WhatsAppCallout } from "./WhatsAppCallout";
import Link from "next/link";
import { ARTICLE_SORTS, articleCounts, listArticles, type Article } from "@/lib/data";
import { ARTICLE_SECTIONS, label, ARTICLE_CATEGORIES, type SectionKey } from "@/lib/labels";
import { formatDate, readingMinutes } from "@/lib/format";
import { AD_SLOTS } from "@/lib/ads";
import { Container, EmptyState, Kicker } from "./ui";
import { Thumb } from "./Thumb";
import { Icon } from "./Icon";
import { NewsletterForm } from "./Forms";
import { CategoryTabs } from "./CategoryTabs";
import { FadeIn } from "./Motion";
import { AdSlot } from "./AdSlot";
import { IjcricCallout } from "./IjcricCallout";

const ALL = {
  path: "/articles", kicker: "Guides & Research",
  title: "Guides, research and explainers for scholars",
  intro: "Everything we publish on applying, researching and building an academic career, in one place.",
  topics: [] as readonly string[],
};

function Meta({ a }: { a: Article }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-3">
      <span>{a.author}</span>
      {a.published_on && <time dateTime={a.published_on}>{formatDate(a.published_on)}</time>}
      <span>{readingMinutes(a.body)} min read</span>
    </p>
  );
}

function Card({ a }: { a: Article }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-navy/30">
      <Thumb src={a.image_url} category={a.category} className="aspect-[16/9] w-full" />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red">{label(ARTICLE_CATEGORIES, a.category)}</p>
        <h2 className="mt-2 text-xl leading-snug">
          <Link href={`/articles/${a.slug}`} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-red/50 group-hover:underline-offset-4">{a.title}</Link>
        </h2>
        <p className="mt-2 line-clamp-3 text-ink-2">{a.excerpt}</p>
        <div className="mt-auto pt-5"><Meta a={a} /></div>
      </div>
    </article>
  );
}

/** Article list used by /articles and the three section pages (/research, /knowledge, /learning). */
export async function ArticleListing({ section, q: rawQ, sort: rawSort }: { section?: SectionKey; q?: string; sort?: string }) {
  const info = section ? ARTICLE_SECTIONS[section] : ALL;
  const category = section ? ARTICLE_SECTIONS[section].category : undefined;
  const q = rawQ?.trim().slice(0, 100) || "";
  const sort = rawSort && rawSort in ARTICLE_SORTS ? rawSort : "";
  const [items, counts] = await Promise.all([listArticles(category, 60, q || undefined, sort || undefined), articleCounts()]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs = [
    { href: "/articles", label: "All", count: total },
    ...Object.values(ARTICLE_SECTIONS).map((s) => ({ href: s.path, label: s.name, count: counts[s.category] ?? 0 })),
  ];
  // Search results are a plain grid; otherwise the newest (or pinned) article gets the large slot.
  const plain = Boolean(q || sort);
  const lead: Article | undefined = plain ? undefined : items[0];
  const rest = plain ? items : items.slice(1);
  const first = rest.slice(0, 6);
  const more = rest.slice(6);

  return (
    <>
      <section className="border-b border-line bg-soft">
        <Container className="py-12 sm:py-16">
          <Kicker>{info.kicker}</Kicker>
          <h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl">{info.title}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{info.intro}</p>
          {info.topics.length > 0 && (
            <p className="mt-4 text-sm text-ink-3">Covers: {info.topics.join(" · ")}</p>
          )}
          <form action={info.path} role="search" className="mt-8 flex max-w-xl items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-5">
            <Icon name="search" className="text-ink-3" />
            <label className="flex-1"><span className="sr-only">Search {section ? info.kicker : "articles"}</span>
              <input name="q" type="search" defaultValue={q} placeholder={section ? `Search ${ARTICLE_SECTIONS[section].name.toLowerCase()}` : "Search all articles"}
                className="h-10 w-full bg-transparent px-1 outline-none placeholder:text-ink-3" />
            </label>
            <button className="btn btn-navy btn-sm h-10">Search</button>
          </form>
        </Container>
      </section>

      <Container className="py-10" data-search-results={q ? items.length : undefined}>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <CategoryTabs tabs={tabs} active={info.path} />
          <form action={info.path} method="get" className="flex items-center gap-2" aria-label="Sort articles">
            {q && <input type="hidden" name="q" value={q} />}
            <label className="flex items-center gap-2 text-sm"><span className="text-ink-2">Sort</span>
              <select name="sort" defaultValue={sort} className="field h-10 w-auto py-0">
                <option value="">Featured first</option>
                {Object.entries(ARTICLE_SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            <button className="btn btn-outline btn-sm h-10">Apply</button>
          </form>
          {q && (
            <p className="text-sm text-ink-2">
              {items.length} result{items.length === 1 ? "" : "s"} for <strong className="text-ink">&ldquo;{q}&rdquo;</strong> ·{" "}
              <Link href={info.path} className="font-medium text-navy underline">Clear</Link>
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState title={q ? "No articles match that search" : "Nothing published here yet"}
            body={q ? "Try a shorter or different phrase." : "New articles in this section will appear here."} />
        ) : (
          <>
            {lead && (
              <article className="group relative mb-10 grid overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-navy/30 md:grid-cols-[1.15fr_1fr]">
                <Thumb src={lead.image_url} category={lead.category} className="aspect-[16/10] h-full w-full md:aspect-auto md:min-h-[22rem]" />
                <div className="flex flex-col justify-center p-7 sm:p-10">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red">
                    {lead.featured ? "Featured · " : ""}{label(ARTICLE_CATEGORIES, lead.category)}
                  </p>
                  <h2 className="mt-3 text-3xl leading-tight sm:text-[2.2rem]">
                    <Link href={`/articles/${lead.slug}`} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-red/50 group-hover:underline-offset-4">{lead.title}</Link>
                  </h2>
                  <p className="mt-4 text-lg text-ink-2">{lead.excerpt}</p>
                  <div className="mt-6"><Meta a={lead} /></div>
                </div>
              </article>
            )}

            {first.length > 0 && (
              <div className="reveal-stagger grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {first.map((a) => <Card key={a.id} a={a} />)}
              </div>
            )}

            <FadeIn inView className="my-12 grid gap-6 rounded-2xl bg-navy p-8 text-white sm:p-10 md:grid-cols-[1fr_1.1fr] md:items-center">
              <div>
                <h2 className="text-2xl text-white sm:text-3xl">New articles by email</h2>
                <p className="mt-2 text-white/80">A short email when new scholarships and guides are published. Unsubscribe any time.</p>
              </div>
              <NewsletterForm dark source="listing" button="Join" />
            </FadeIn>

            <WhatsAppCallout placement="articles" className="mb-12" />
            <AdSlot slot={AD_SLOTS.list} />

            {more.length > 0 && (
              <div className="reveal-stagger grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {more.map((a) => <Card key={a.id} a={a} />)}
              </div>
            )}
          </>
        )}

        {section === "research" && <div className="mt-14"><IjcricCallout placement="research_section" /></div>}

        <p className="mt-14 border-t border-line pt-8 text-ink-2">
          Researchers, lecturers and past scholarship winners can write for us.{" "}
          <Link href="/submit?kind=article" className="font-semibold text-navy underline underline-offset-4">Pitch a guest article</Link>
        </p>
      </Container>
    </>
  );
}
