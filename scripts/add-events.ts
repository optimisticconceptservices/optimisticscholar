/**
 * Adds a batch of events (a JSON file in content/events/) to a database.
 *
 *   node --env-file=.env.local --experimental-strip-types scripts/add-events.ts content/events/2026-12-18-elitechub.json            (check only)
 *   node --env-file=.env.local --experimental-strip-types scripts/add-events.ts content/events/2026-12-18-elitechub.json --confirm  (write)
 *
 * Each item is checked first (required fields, known kind/mode, an https registration link, a future
 * start date). Items are matched by slug: new ones are added and published, existing ones updated.
 */
import { readFileSync } from "node:fs";
import { EVENT_KINDS, EVENT_MODES } from "../src/lib/labels.ts";

const [file] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const confirm = process.argv.includes("--confirm");
if (!file) { console.error("Give the JSON file to add."); process.exit(1); }
const items = JSON.parse(readFileSync(file, "utf8")) as Record<string, string | null>[];
const today = new Date().toISOString().slice(0, 10);
const COLS = ["slug", "title", "kind", "mode", "starts_at", "ends_at", "listed_until", "location", "organiser", "fee", "registration_url", "summary", "body", "seo_title", "seo_description", "focus_keyword"];

const problems: string[] = [];
for (const o of items) {
  const name = o.slug || o.title || "(no slug)";
  for (const c of ["slug", "title", "kind", "mode", "starts_at", "summary", "registration_url"]) if (!o[c]) problems.push(`${name}: missing ${c}`);
  if (o.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(o.slug)) problems.push(`${name}: slug must be lower-case words joined by hyphens`);
  if (!(String(o.kind) in EVENT_KINDS)) problems.push(`${name}: unknown kind ${o.kind}`);
  if (!(String(o.mode) in EVENT_MODES)) problems.push(`${name}: unknown mode ${o.mode}`);
  if (!/^https:\/\//.test(String(o.registration_url))) problems.push(`${name}: registration_url must start with https://`);
  if (String(o.starts_at).slice(0, 10) < today) problems.push(`${name}: starts_at ${o.starts_at} is in the past`);
  if ((o.summary ?? "").length > 300) problems.push(`${name}: summary over 300 characters`);
  if ((o.seo_description ?? "").length > 160) problems.push(`${name}: seo_description over 160 characters`);
  if ((o.seo_title ?? "").length > 70) problems.push(`${name}: seo_title over 70 characters`);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`${items.length} events checked: ${items.map((o) => `${o.slug} (starts ${o.starts_at})`).join(", ")}`);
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
    const cols = [...COLS, "published"];
    const vals = [...COLS.map((c) => o[c] ?? (c === "ends_at" || c === "listed_until" ? null : "")), 1];
    const set = cols.filter((c) => c !== "slug").map((c) => `${c} = EXCLUDED.${c}`).join(", ");
    const r = await tx.unsafe(`INSERT INTO events (${cols.join(", ")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(", ")})
      ON CONFLICT (slug) DO UPDATE SET ${set}, updated_at = to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS') RETURNING (xmax = 0) AS fresh`, vals as never[]);
    if (r[0]?.fresh) added++; else updated++;
  }
});
console.log(`${added} added, ${updated} updated. They appear on the site within about 10 minutes.`);
await sql.end();
