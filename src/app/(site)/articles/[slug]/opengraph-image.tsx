import { getArticle } from "@/lib/data";
import { ARTICLE_CATEGORIES, label } from "@/lib/labels";
import { formatDate, readingMinutes } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Optimistic Scholar article";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getArticle((await params).slug);
  if (!a) return ogCard({ kicker: "Optimistic Scholar", title: "Guides & Research" });
  return ogCard({
    kicker: label(ARTICLE_CATEGORIES, a.category), title: a.title,
    meta: [a.author, a.published_on && formatDate(a.published_on), `${readingMinutes(a.body)} min read`].filter(Boolean).join("  ·  "),
  });
}
