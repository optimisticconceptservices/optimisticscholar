import type { Metadata } from "next";
import type { Seo } from "./data";

/** Page metadata from an item, using the admin's SEO overrides where they are filled in. */
export function itemMetadata(item: Seo & { title: string }, opts: {
  path: string; description: string; type?: "article" | "website"; publishedTime?: string | null; authors?: string[];
}): Metadata {
  const title = item.seo_title?.trim() || item.title;
  const description = item.seo_description?.trim() || opts.description;
  return {
    title: { absolute: item.seo_title?.trim() ? title : `${title} | Optimistic Scholar` },
    description,
    alternates: { canonical: opts.path, types: { "text/markdown": `${opts.path}.md` } },
    ...(item.focus_keyword?.trim() ? { keywords: [item.focus_keyword.trim()] } : {}),
    ...(opts.authors ? { authors: opts.authors.map((name) => ({ name })) } : {}),
    robots: item.noindex ? { index: false, follow: true } : undefined,
    openGraph: { title, description, type: opts.type ?? "article", url: opts.path, ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}) },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Plain text from the site's Markdown (for structured-data descriptions). */
export function markdownToText(md: string) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")          // images
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")         // links → their text
    .replace(/^#{1,6}\s+/gm, "")                     // heading marks
    .replace(/^\s*>\s?/gm, "")                       // quotes
    .replace(/\*\*|\*|__|`/g, "")                    // emphasis / code marks
    .replace(/^\s*---+\s*$/gm, "")                   // dividers
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
