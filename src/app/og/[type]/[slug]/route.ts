import ArticleImage from "@/app/(site)/articles/[slug]/opengraph-image";
import OpportunityImage from "@/app/(site)/opportunities/[slug]/opengraph-image";
import EventImage from "@/app/(site)/events/[slug]/opengraph-image";

/**
 * Stable image address for each item (/og/articles/<slug> etc.), used in structured
 * data. The social-preview images Next.js generates have changing URLs, but Google's
 * article and event rich results need an image URL it can rely on.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ type: string; slug: string }> }) {
  const { type, slug } = await params;
  const p = Promise.resolve({ slug });
  const res = type === "articles" ? await ArticleImage({ params: p })
    : type === "opportunities" ? await OpportunityImage({ params: p })
    : type === "events" ? await EventImage({ params: p }) : null;
  if (!res) return new Response("Not found", { status: 404 });
  res.headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  return res;
}
