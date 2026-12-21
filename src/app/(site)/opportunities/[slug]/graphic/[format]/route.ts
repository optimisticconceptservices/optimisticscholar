import { getOpportunity } from "@/lib/data";
import { query } from "@/lib/db";
import { SITE_URL } from "@/lib/format";
import { GRAPHIC_SIZES, opportunityGraphic, type GraphicFormat } from "@/lib/opportunity-graphic";

/**
 * Ready-made posters: /opportunities/<slug>/graphic/card (site cards), /wide (link previews),
 * /square (Instagram/Facebook post) and /story (WhatsApp/Instagram status).
 * All are drawn while the site is being built, so a page full of cards never opens database
 * connections (Supabase allows only 15, and running out takes the whole site down). A listing added
 * later is drawn on first request, then cached. Redrawn at most daily, and at once when the admin saves.
 */
export const dynamic = "force-static";
export const revalidate = 86400;
export async function generateStaticParams() {
  const rows = await query<{ slug: string }>("SELECT slug FROM opportunities WHERE published = 1");
  return rows.flatMap(({ slug }) => Object.keys(GRAPHIC_SIZES).map((format) => ({ slug, format })));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; format: string }> }) {
  const { slug, format } = await params;
  if (!Object.hasOwn(GRAPHIC_SIZES, format)) return new Response("Not found", { status: 404 });
  const o = await getOpportunity(slug);
  if (!o) return new Response("Not found", { status: 404 });
  return opportunityGraphic(o, format as GraphicFormat, new URL(SITE_URL).host);
}
