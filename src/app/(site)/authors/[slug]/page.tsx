import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listArticles } from "@/lib/data";
import { AUTHORS, authorBySlug, authorFor } from "@/lib/authors";
import { ARTICLE_CATEGORIES, label } from "@/lib/labels";
import { formatDate, readingMinutes, SITE_URL } from "@/lib/format";
import { Breadcrumbs, Container } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { AuthorAvatar, authorJsonLd } from "@/components/AuthorBox";

export const revalidate = 600;
export function generateStaticParams() { return AUTHORS.map((a) => ({ slug: a.slug })); }

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = authorBySlug((await params).slug);
  if (!a) return { title: "Not found" };
  return {
    title: `${a.name} — ${a.role}`,
    description: a.short.slice(0, 160),
    alternates: { canonical: `/authors/${a.slug}` },
    openGraph: { type: "profile", title: a.name, description: a.short, url: `/authors/${a.slug}`, ...(a.image ? { images: [a.image] } : {}) },
  };
}

export default async function AuthorPage({ params }: Props) {
  const a = authorBySlug((await params).slug);
  if (!a) notFound();
  const articles = (await listArticles(undefined, 500, undefined, "newest")).filter((x) => authorFor(x.author).slug === a.slug);
  const path = `/authors/${a.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE_URL}${path}`,
    mainEntity: authorJsonLd(a),
    ...(articles[0] ? { dateModified: articles[0].updated_at.slice(0, 10) } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="py-10">
        <Breadcrumbs items={[{ href: "/about", label: "About" }]} />
        <div className="grid gap-12 lg:grid-cols-[1fr_300px]">
          <div className="max-w-3xl">
            <div className="flex items-center gap-6">
              <AuthorAvatar author={a} size={112} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">{a.kind === "team" ? "Editorial team" : "Author"}</p>
                <h1 className="mt-2 text-4xl leading-tight">{a.name}</h1>
                <p className="mt-1 text-ink-2">{a.role}</p>
              </div>
            </div>
            <div className="mt-8"><Markdown source={a.bio} /></div>
          </div>
          <aside className="space-y-6">
            <div className="rounded-2xl border border-line p-5">
              <p className="mb-3 font-semibold text-navy">Writes about</p>
              <ul className="space-y-1.5 text-sm text-ink-2">{a.expertise.map((e) => <li key={e}>• {e}</li>)}</ul>
            </div>
            {a.affiliations?.length ? (
              <div className="rounded-2xl border border-line p-5">
                <p className="mb-3 font-semibold text-navy">Affiliations</p>
                <ul className="space-y-1.5 text-sm text-ink-2">{a.affiliations.map((o) => <li key={o.name}>{o.url ? <a href={o.url} rel="noopener" className="underline">{o.name}</a> : o.name}</li>)}</ul>
              </div>
            ) : null}
            {a.sameAs?.length ? (
              <div className="rounded-2xl border border-line p-5">
                <p className="mb-3 font-semibold text-navy">Elsewhere</p>
                <ul className="space-y-1.5 text-sm">{a.sameAs.map((u) => <li key={u}><a href={u} rel="me noopener" className="text-navy underline">{new URL(u).hostname.replace(/^www\./, "")}</a></li>)}</ul>
              </div>
            ) : null}
          </aside>
        </div>

        <section className="mt-14 border-t border-line pt-10">
          <h2 className="mb-6 text-2xl">{articles.length ? `Articles (${articles.length})` : "Articles"}</h2>
          {articles.length === 0 ? <p className="text-ink-2">No published articles yet.</p> : (
            <div className="grid gap-5 md:grid-cols-3">
              {articles.map((r) => (
                <article key={r.id} className="relative flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] transition-colors hover:border-navy/30">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red">{label(ARTICLE_CATEGORIES, r.category)}</p>
                  <h3 className="mt-2 text-lg leading-snug"><Link href={`/articles/${r.slug}`} className="after:absolute after:inset-0">{r.title}</Link></h3>
                  <p className="mt-2 line-clamp-2 text-sm text-ink-2">{r.excerpt}</p>
                  <p className="mt-auto pt-4 text-xs text-ink-3">{r.published_on ? formatDate(r.published_on) + " · " : ""}{readingMinutes(r.body)} min read</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </Container>
    </>
  );
}
