import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { AD_SLOTS } from "@/lib/ads";
import Link from "next/link";
import { articleCounts, listArticles, type Article } from "@/lib/data";
import { ARTICLE_CATEGORIES, label } from "@/lib/labels";
import { formatDate, readingMinutes } from "@/lib/format";
import { Container, EmptyState, Kicker } from "@/components/ui";
import { Thumb } from "@/components/Thumb";
import { Icon } from "@/components/Icon";
import { NewsletterForm } from "@/components/Forms";
import { CategoryTabs } from "@/components/CategoryTabs";
import { FadeIn, Lift, Stagger, StaggerItem } from "@/components/Motion";

export const dynamic = "force-dynamic";

const INTRO: Record<string, string> = {
  "": "Clear, practical writing on scholarships, academic writing, research methods and academic careers.",
  guides: "Step-by-step help with applications, personal statements, CVs and interviews.",
  research: "Research methods, proposals, publishing and getting your work seen.",
  knowledge: "Explainers on higher education, funding systems and academic life around the world.",
};

type SP = Promise<{ category?: string; q?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { category, q } = await searchParams;
  const cat = category && category in ARTICLE_CATEGORIES ? category : "";
  return {
    title: cat ? `${label(ARTICLE_CATEGORIES, cat)} — Guides & Research` : "Guides & Research",
    description: INTRO[cat],
    alternates: { canonical: cat ? `/articles?category=${cat}` : "/articles" },
    // Search result pages are useful to people but thin for Google.
    ...(q ? { robots: { index: false, follow: true } } : {}),
  };
}

function Meta({ a }: { a: Article }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-3">
      <span>{a.author}</span>
      {a.published_on && <time dateTime={a.published_on}>{formatDate(a.published_on)}</time>}
      <span className="flex items-center gap-1"><Icon name="clock" size={14} />{readingMinutes(a.body)} min read</span>
    </p>
  );
}

function Card({ a }: { a: Article }) {
  return (
    <Lift className="h-full">
      <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-pop)]">
        <Thumb src={a.image_url} icon="book" className="aspect-[16/9] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="flex flex-1 flex-col p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red">{label(ARTICLE_CATEGORIES, a.category)}</p>
          <h2 className="mt-2 text-xl leading-snug">
            <Link href={`/articles/${a.slug}`} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-red/50">{a.title}</Link>
          </h2>
          <p className="mt-2 line-clamp-3 text-ink-2">{a.excerpt}</p>
          <div className="mt-auto pt-5"><Meta a={a} /></div>
        </div>
      </article>
    </Lift>
  );
}

export default async function ArticlesPage({ searchParams }: { searchParams: SP }) {
  const { category, q: rawQ } = await searchParams;
  const cat = category && category in ARTICLE_CATEGORIES ? category : "";
  const q = rawQ?.trim().slice(0, 100) || "";
  const [items, counts] = await Promise.all([listArticles(cat || undefined, 60, q || undefined), articleCounts()]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs = [{ value: "", label: "All", count: total }, ...Object.entries(ARTICLE_CATEGORIES).map(([v, l]) => ({ value: v, label: l, count: counts[v] ?? 0 }))];
  // Search results are a plain grid; otherwise the first article gets the big featured slot.
  const lead: Article | undefined = q ? undefined : items[0];
  const rest = q ? items : items.slice(1);
  const first = rest.slice(0, 6);
  const more = rest.slice(6);

  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-surface to-soft">
        <Container className="py-12 sm:py-16">
          <FadeIn><Kicker>Guides &amp; Research</Kicker></FadeIn>
          <FadeIn delay={0.06}><h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl">Learn how to apply, research and publish</h1></FadeIn>
          <FadeIn delay={0.12}><p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{INTRO[cat]}</p></FadeIn>
          <FadeIn delay={0.18}>
            <form action="/articles" role="search" className="mt-8 flex max-w-xl items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-5 shadow-[var(--shadow-card)]">
              {cat && <input type="hidden" name="category" value={cat} />}
              <Icon name="search" className="text-navy" />
              <label className="flex-1"><span className="sr-only">Search articles</span>
                <input name="q" type="search" defaultValue={q} placeholder="Search guides, e.g. personal statement" className="h-10 w-full bg-transparent px-1 outline-none placeholder:text-ink-3" />
              </label>
              <button className="btn btn-navy btn-sm h-10">Search</button>
            </form>
          </FadeIn>
        </Container>
      </section>

      <Container className="py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <CategoryTabs tabs={tabs} active={cat} q={q} />
          {q && (
            <p className="text-sm text-ink-2">
              {items.length} result{items.length === 1 ? "" : "s"} for <strong className="text-ink">&ldquo;{q}&rdquo;</strong> ·{" "}
              <Link href={cat ? `/articles?category=${cat}` : "/articles"} className="font-medium text-navy underline">Clear</Link>
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState title={q ? "No articles match that search" : "No articles here yet"} body={q ? "Try a shorter or different phrase." : undefined} />
        ) : (
          <>
            {lead && (
              <FadeIn inView className="mb-10">
                <article className="group relative grid overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-pop)] md:grid-cols-[1.15fr_1fr]">
                  <Thumb src={lead.image_url} icon="book" className="aspect-[16/10] h-full w-full transition-transform duration-700 group-hover:scale-[1.02] md:aspect-auto md:min-h-[22rem]" />
                  <div className="flex flex-col justify-center p-7 sm:p-10">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-red">
                      <span className="rounded-full bg-red px-2.5 py-1 text-white">{lead.featured ? "Featured" : "Latest"}</span>
                      {label(ARTICLE_CATEGORIES, lead.category)}
                    </p>
                    <h2 className="mt-4 text-3xl leading-tight sm:text-[2.2rem]">
                      <Link href={`/articles/${lead.slug}`} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-red/50">{lead.title}</Link>
                    </h2>
                    <p className="mt-4 text-lg text-ink-2">{lead.excerpt}</p>
                    <div className="mt-6"><Meta a={lead} /></div>
                    <span className="mt-6 inline-flex items-center gap-2 font-semibold text-navy">Read the guide <Icon name="arrow" size={16} className="transition-transform group-hover:translate-x-1" /></span>
                  </div>
                </article>
              </FadeIn>
            )}

            {first.length > 0 && (
              <Stagger className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {first.map((a) => <StaggerItem key={a.id}><Card a={a} /></StaggerItem>)}
              </Stagger>
            )}

            <FadeIn inView className="my-12 grid gap-6 rounded-3xl bg-navy p-8 text-white sm:p-10 md:grid-cols-[1fr_1.1fr] md:items-center">
              <div>
                <h2 className="text-2xl text-white sm:text-3xl">New guides, straight to your inbox</h2>
                <p className="mt-2 text-white/80">One useful email when new scholarships and guides go live. No spam.</p>
              </div>
              <NewsletterForm dark />
            </FadeIn>

            <AdSlot slot={AD_SLOTS.list} />

            {more.length > 0 && (
              <Stagger className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {more.map((a) => <StaggerItem key={a.id}><Card a={a} /></StaggerItem>)}
              </Stagger>
            )}
          </>
        )}

        <div className="mt-14 rounded-2xl border border-dashed border-line p-6 text-center">
          <p className="font-serif text-xl text-navy">Have expertise to share?</p>
          <p className="mt-1 text-ink-2">We welcome guest guides from researchers, lecturers and past scholarship winners.</p>
          <Link href="/submit?kind=article" className="btn btn-outline btn-sm mt-4">Pitch a guest article</Link>
        </div>
      </Container>
    </>
  );
}
