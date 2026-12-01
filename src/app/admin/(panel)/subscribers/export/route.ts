import { isAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** CSV of newsletter subscribers. Values starting with = + - @ are prefixed so spreadsheets don't run them as formulas. */
export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorised", { status: 401 });
  const rows = await query<{ email: string; name: string; interests: string; source: string; consent_version: string; consent_at: string | null; created_at: string }>(
    "SELECT email, name, interests, source, consent_version, consent_at, created_at FROM subscribers ORDER BY created_at");
  const cell = (s: string) => `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  const csv = ["email,name,interests,signed_up_via,consent_version,consent_at_utc,subscribed_at",
    ...rows.map((r) => [r.email, r.name, r.interests, r.source, r.consent_version, r.consent_at ?? "", r.created_at].map(cell).join(","))].join("\r\n");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
