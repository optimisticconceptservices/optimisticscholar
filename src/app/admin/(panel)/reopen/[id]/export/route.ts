import { isAdmin } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

/** CSV of people waiting for one opportunity to reopen (for emailing them from your own tool). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Unauthorised", { status: 401 });
  const id = Number((await params).id);
  const o = await queryOne<{ slug: string }>("SELECT slug FROM opportunities WHERE id = ?", [id]);
  if (!o) return new Response("Not found", { status: 404 });
  const rows = await query<{ email: string; created_at: string; consent_version: string }>(
    "SELECT email, created_at, consent_version FROM reopen_alerts WHERE opportunity_id = ? ORDER BY created_at", [id]);
  const cell = (s: string) => `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  const csv = ["email,asked_at_utc,consent_version", ...rows.map((r) => [r.email, r.created_at, r.consent_version].map(cell).join(","))].join("\r\n");
  return new Response(csv, { headers: {
    "content-type": "text/csv; charset=utf-8", "cache-control": "no-store",
    "content-disposition": `attachment; filename="reopen-alerts-${o.slug}.csv"`,
  } });
}
