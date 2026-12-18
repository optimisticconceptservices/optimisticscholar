import Link from "next/link";
import type { Author } from "@/lib/authors";
import { SITE_NAME, SITE_URL } from "@/lib/format";

/** schema.org author for an article: a Person with credentials, or the editorial team. */
export function authorJsonLd(a: Author) {
  const url = `${SITE_URL}/authors/${a.slug}`;
  if (a.kind === "team") return { "@type": "Organization", "@id": `${url}#team`, name: a.name, url, parentOrganization: { "@id": `${SITE_URL}/#org` } };
  return {
    "@type": "Person", "@id": `${url}#person`, name: a.name, url, jobTitle: a.role, description: a.short,
    ...(a.image ? { image: `${SITE_URL}${a.image}` } : {}),
    knowsAbout: a.expertise,
    ...(a.sameAs?.length ? { sameAs: a.sameAs } : {}),
    ...(a.affiliations?.length ? { affiliation: a.affiliations.map((o) => ({ "@type": "Organization", name: o.name, ...(o.url ? { url: o.url } : {}) })) } : {}),
    worksFor: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
}

export function AuthorAvatar({ author, size = 64 }: { author: Author; size?: number }) {
  if (author.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={author.image} alt={author.name} width={size} height={size} className="shrink-0 rounded-full border border-line object-cover" style={{ width: size, height: size }} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo.png" alt="" width={size} height={size} className="shrink-0 rounded-full border border-line bg-navy object-contain p-2" style={{ width: size, height: size }} />
  );
}

/** Shown under every article: who wrote it and why they are worth listening to. */
export function AuthorBox({ author }: { author: Author }) {
  return (
    <section aria-label="About the author" className="mt-12 flex gap-5 rounded-2xl border border-line bg-muted p-6">
      <AuthorAvatar author={author} />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">Written by</p>
        <p className="mt-1 font-serif text-xl text-navy">
          <Link href={`/authors/${author.slug}`} rel="author" className="hover:underline">{author.name}</Link>
        </p>
        <p className="text-sm text-ink-3">{author.role}</p>
        <p className="mt-3 text-sm leading-relaxed text-ink-2">{author.short}</p>
        <Link href={`/authors/${author.slug}`} className="mt-3 inline-block text-sm font-semibold text-navy hover:underline">More about {author.kind === "team" ? "our editors" : author.name.replace(/^Dr\.?\s+/, "").split(" ")[0]} →</Link>
      </div>
    </section>
  );
}
