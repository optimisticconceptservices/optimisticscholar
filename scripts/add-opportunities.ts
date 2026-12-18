/**
 * Adds a batch of researched opportunities (a JSON file in content/opportunities/) to a database.
 *
 *   node --env-file=.env.local --experimental-strip-types scripts/add-opportunities.ts content/opportunities/2026-12-18.json            (check only)
 *   node --env-file=.env.local --experimental-strip-types scripts/add-opportunities.ts content/opportunities/2026-12-18.json --confirm  (write)
 *
 * Each item is checked before anything is written (required fields, known type/level/funding,
 * an https official link, a future deadline). Items are matched by slug: new ones are added and
 * published, existing ones are updated. verified_on is set to today.
 */
import { readFileSync } from "node:fs";
import { OPPORTUNITY_TYPES, LEVELS, FUNDING } from "../src/lib/labels.ts";

const [file] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const confirm = process.argv.includes("--confirm");
if (!file) { console.error("Give the JSON file to add."); process.exit(1); }
const items = JSON.parse(readFileSync(file, "utf8")) as Record<string, string | null>[];
const today = new Date().toISOString().slice(0, 10);
const COLS = ["slug", "title", "type", "provider", "country", "level", "funding", "amount", "deadline", "summary", "body", "official_url", "seo_title", "seo_description", "focus_keyword"];

const problems: string[] = [];
for (const o of items) {
  const name = o.slug || o.title || "(no slug)";
  for (const c of ["slug", "title", "type", "provider", "summary", "body", "official_url"]) if (!o[c]) problems.push(`${name}: missing ${c}`);
  if (o.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(o.slug)) problems.push(`${name}: slug must be lower-case words joined by hyphens`);
  if (!(String(o.type) in OPPORTUNITY_TYPES)) problems.push(`${name}: unknown type ${o.type}`);
  if (!(String(o.level) in LEVELS)) problems.push(`${name}: unknown level ${o.level}`);
  if (!(String(o.funding) in FUNDING)) problems.push(`${name}: unknown funding ${o.funding}`);
  if (!/^https:\/\//.test(String(o.official_url))) problems.push(`${name}: official_url must start with https://`);
  if (o.deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(o.deadline) || o.deadline < today)) problems.push(`${name}: deadline ${o.deadline} is not a future YYYY-MM-DD date`);
  if ((o.seo_description ?? "").length > 160) problems.push(`${name}: seo_description over 160 characters`);
  if ((o.seo_title ?? "").length > 70) problems.push(`${name}: seo_title over 70 characters`);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`${items.length} opportunities checked: ${items.map((o) => `${o.slug} (closes ${o.deadline ?? "rolling"})`).join(", ")}`);
if (!confirm) { console.log("Run again with --confirm to write them."); process.exit(0); }

const raw = (process.env.DATABASE_URL || "").trim();
if (!/^postgres(ql)?:\/\//.test(raw)) { console.error("DATABASE_URL must be a Postgres address."); process.exit(1); }
const m = /^(postgres(?:ql)?:\/\/)([^:/@]+):(.*)@([^@]+)$/i.exec(raw);
let url = raw;
if (m) { let pw = m[3]!; try { pw = decodeURIComponent(pw); } catch { /* raw */ } url = `${m[1]}${m[2]}:${encodeURIComponent(pw)}@${m[4]}`; }
url = url.replace(/(\.pooler\.supabase\.com):6543(\/|$)/i, "$1:5432$2");
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const { default: postgres } = await import("postgres");
const sql = postgres(url, { prepare: false, max: 1, ssl: local ? false : "require", onnotice: () => {} });

let added = 0, updated = 0;
await sql.begin(async (tx) => {
  for (const o of items) {
    const cols = [...COLS, "verified_on", "published"];
    const vals = [...COLS.map((c) => o[c] ?? (c === "deadline" ? null : "")), today, 1];
    const set = cols.filter((c) => c !== "slug").map((c) => `${c} = EXCLUDED.${c}`).join(", ");
    const r = await tx.unsafe(`INSERT INTO opportunities (${cols.join(", ")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(", ")})
      ON CONFLICT (slug) DO UPDATE SET ${set}, updated_at = to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS') RETURNING (xmax = 0) AS fresh`, vals as never[]);
    if (r[0]?.fresh) added++; else updated++;
  }
});
console.log(`${added} added, ${updated} updated. They appear on the site within about 10 minutes.`);
await sql.end();
