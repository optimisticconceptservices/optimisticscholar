import { getOpportunity } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { GRAPHIC_SIZES, opportunityGraphic, type GraphicFormat } from "@/lib/opportunity-graphic";

/**
 * Ready-to-post graphics: /opportunities/<slug>/graphic/square (Instagram/Facebook post),
 * /story (WhatsApp/Instagram status) or /wide. Add ?download=1 to save the file.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; format: string }> }) {
  const { slug, format } = await params;
  if (!(format in GRAPHIC_SIZES)) return new Response("Not found", { status: 404 });
  const o = await getOpportunity(slug);
  if (!o) return new Response("Not found", { status: 404 });
  const img = opportunityGraphic(o, format as GraphicFormat, new URL(SITE_URL).host);
  const headers = new Headers(img.headers);
  headers.set("X-Robots-Tag", "noindex");
  if (new URL(req.url).searchParams.has("download")) headers.set("Content-Disposition", `attachment; filename="${slug}-${format}.png"`);
  return new Response(img.body, { status: 200, headers });
}
