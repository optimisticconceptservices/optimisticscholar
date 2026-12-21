import { getOpportunity } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { GRAPHIC_SIZES, opportunityGraphic, type GraphicFormat } from "@/lib/opportunity-graphic";

/**
 * Ready-made posters: /opportunities/<slug>/graphic/card (site cards), /wide (link previews),
 * /square (Instagram/Facebook post) and /story (WhatsApp/Instagram status).
 * Each one is drawn on first request, then served from the cache like a normal picture (redrawn at
 * most hourly, and at once when the admin saves), so a page full of cards does not query the database.
 */
export const dynamic = "force-static";
export const revalidate = 3600;
export async function generateStaticParams() { return []; }

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; format: string }> }) {
  const { slug, format } = await params;
  if (!Object.hasOwn(GRAPHIC_SIZES, format)) return new Response("Not found", { status: 404 });
  const o = await getOpportunity(slug);
  if (!o) return new Response("Not found", { status: 404 });
  return opportunityGraphic(o, format as GraphicFormat, new URL(SITE_URL).host);
}
