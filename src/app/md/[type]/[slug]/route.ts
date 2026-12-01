import { getArticle, getEvent, getOpportunity } from "@/lib/data";
import { articleMd, eventMd, opportunityMd, textResponse } from "@/lib/knowledge";

export const dynamic = "force-dynamic";

/** Clean Markdown of one page, served at /articles/<slug>.md etc. (see rewrites in next.config.ts). */
export async function GET(_req: Request, { params }: { params: Promise<{ type: string; slug: string }> }) {
  const { type, slug } = await params;
  const item =
    type === "articles" ? await getArticle(slug).then((a) => a && !a.noindex && articleMd(a)) :
    type === "opportunities" ? await getOpportunity(slug).then((o) => o && !o.noindex && opportunityMd(o)) :
    type === "events" ? await getEvent(slug).then((e) => e && !e.noindex && eventMd(e)) : null;
  if (!item) return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  return textResponse(item, "text/markdown");
}
