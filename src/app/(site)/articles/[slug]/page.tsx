import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { AD_SLOTS } from "@/lib/ads";
import { itemMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticle, relatedArticles } from "@/lib/data";
import { ARTICLE_CATEGORIES, label, sectionForCategory } from "@/lib/labels";
import { formatDate, readingMinutes, SITE_NAME, SITE_URL } from "@/lib/format";
import { Breadcrumbs, Container } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { NewsletterForm } from "@/components/Forms";
import { ShareButtons } from "@/components/ShareButtons";
import { IjcricCallout } from "@/components/IjcricCallout";
import { ReadingProgress, TableOfContents } from "@/components/SiteEffects";
import { Icon } from "@/components/Icon";

// Cached and served instantly; rebuilt at most every 10 minutes, and immediately
// whenever the admin saves (revalidatePath). Pages are generated on first visit,
// so the build never needs the database.
export const revalidate = 600;
export async function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

const headingId = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getArticle((await params).slug);
  if (!a) return { title: "Not found" };
  return itemMetadata(a, { path: `/articles/${a.slug}`, description: a.excerpt, publishedTime: a.published_on, authors: [a.author || SITE_NAME] });
}

export default async function ArticlePage({ params }: Props) {
  const a = await getArticle((await params).slug);
  if (!a) notFound();
  const related = await relatedArticles(a);
  const headings = [...a.body.matchAll(/^##\s+(.+)$/gm)].map((m) => ({ text: m[1]!.trim(), id: headingId(m[1]!.trim()) }));
  const minutes = readingMinutes(a.body);
  const path = `/articles/${a.slug}`;
  const section = sectionForCategory(a.category);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article", "@id": `${SITE_URL}${path}#article`, headline: a.title, description: a.excerpt,
        datePublished: a.published_on, dateModified: a.updated_at.slice(0, 10), inLanguage: "en",
        articleSection: section.name, wordCount: a.body.trim().split(/\s+/).length, isAccessibleForFree: true,
        ...(a.focus_keyword ? { keywords: a.focus_keyword } : {}),
        image: [a.image_url || `${SITE_URL}/og/articles/${a.slug}`],
        author: { "@type": a.author && a.author !== SITE_NAME && !/editors?$/i.test(a.author) ? "Person" : "Organization", name: a.author || SITE_NAME },
        publisher: { "@id": `${SITE_URL}/#org` },
        mainEntityOfPage: `${SITE_URL}${path}`,
      },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: section.kicker, item: `${SITE_URL}${section.path}` },
        { "@type": "ListItem", position: 3, name: a.title, item: `${SITE_URL}${path}` },
      ] },
    ],
  };

  return (
    <>
      <ReadingProgress target="#article-body" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="py-10">
        <Breadcrumbs items={[{ href: sectionForCategory(a.category).path, label: sectionForCategory(a.category).kicker }]} />
        <div className="grid gap-12 lg:grid-cols-[1fr_260px]">
          <article id="article-body" className="min-w-0 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">{label(ARTICLE_CATEGORIES, a.category)}</p>
            <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{a.title}</h1>
            <p className="mt-4 text-lg text-ink-2">{a.excerpt}</p>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
              <p className="text-sm text-ink-3">
                By <span className="font-medium text-ink">{a.author}</span>
                {a.published_on && <> · <time dateTime={a.published_on}>{formatDate(a.published_on)}</time></>}
                {a.published_on && a.updated_at.slice(0, 10) > a.published_on && <> · Updated <time dateTime={a.updated_at.slice(0, 10)}>{formatDate(a.updated_at)}</time></>}
                {" · "}{minutes} min read
              </p>
              <ShareButtons path={path} title={a.title} label="" compact />
            </div>
            {a.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.image_url} alt={a.title} fetchPriority="high" className="mt-8 aspect-[16/9] w-full rounded-2xl border border-line object-cover" />
            )}
            <div className="mt-8"><Markdown source={a.body} /></div>

            <AdSlot slot={AD_SLOTS.inArticle} />
            <div className="mt-12 rounded-2xl border border-line p-6">
              <p className="font-serif text-xl text-navy">Found this useful? Pass it on.</p>
              <p className="mt-1 text-sm text-ink-2">Someone in your group chat might be looking for exactly this.</p>
              <div className="mt-4"><ShareButtons path={path} title={a.title} label="" /></div>
            </div>

            {a.category === "research" && <div className="mt-8"><IjcricCallout placement="research_article" /></div>}

            <div className="reveal mt-8 rounded-2xl border border-line bg-muted p-6">
              <p className="font-serif text-xl text-navy">Get new guides by email</p>
              <div className="mt-4"><NewsletterForm source="article" button="Join" /></div>
            </div>
          </article>
          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-6">
              {headings.length > 1 && (
                <nav aria-label="On this page" className="rounded-2xl border border-line p-5 text-sm">
                  <p className="mb-3 font-semibold text-navy">On this page</p>
                  <TableOfContents items={headings} />
                </nav>
              )}
              <div className="rounded-2xl border border-line p-5">
                <ShareButtons path={path} title={a.title} label="Share" compact />
              </div>
              <Link href="/articles" className="flex items-center gap-1.5 px-1 text-sm font-semibold text-navy hover:underline"><Icon name="back" size={15} />All articles</Link>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="reveal mt-16 border-t border-line pt-10">
            <h2 className="mb-6 text-2xl">Keep reading</h2>
            <div className="reveal-stagger grid gap-5 md:grid-cols-3">
              {related.map((r) => (
                <article key={r.id} className="relative flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] transition-colors hover:border-navy/30">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red">{label(ARTICLE_CATEGORIES, r.category)}</p>
                  <h3 className="mt-2 text-lg leading-snug"><Link href={`/articles/${r.slug}`} className="after:absolute after:inset-0">{r.title}</Link></h3>
                  <p className="mt-2 line-clamp-2 text-sm text-ink-2">{r.excerpt}</p>
                  <p className="mt-auto pt-4 text-xs text-ink-3">{readingMinutes(r.body)} min read</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
