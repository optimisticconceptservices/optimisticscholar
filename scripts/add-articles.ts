/**
 * Publishes articles written as Markdown files with a small header ("front matter").
 *
 *   node --env-file=.env.local --experimental-strip-types --no-warnings scripts/add-articles.ts content/articles/*.md           (check only)
 *   node --env-file=.env.local --experimental-strip-types --no-warnings scripts/add-articles.ts content/articles/*.md --confirm (publish)
 *
 * Header fields (one per line, "key: value"): slug, title, category (guides|research|knowledge), author,
 * excerpt, seo_title, seo_description, focus_keyword, image_url, published_on (YYYY-MM-DD), featured (0|1).
 * Articles are matched by slug: running it again updates them. "published_on" is kept from the first run.
 */
import { readFileSync } from "node:fs";
import postgres from "postgres";

const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const confirm = process.argv.includes("--confirm");
const CATEGORIES = ["guides", "research", "knowledge"];
const today = new Date().toISOString().slice(0, 10);

type Art = Record<string, string>;
const items: Art[] = files.map((f) => {
  const raw = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error(`${f}: missing --- header ---`);
  const o: Art = { body: m[2]!.trim() + "\n" };
  for (const line of m[1]!.split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) o[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return o;
});

const problems: string[] = [];
for (const o of items) {
  const n = o.slug || "(no slug)";
  for (const c of ["slug", "title", "category", "author", "excerpt", "seo_title", "seo_description"]) if (!o[c]) problems.push(`${n}: missing ${c}`);
  if (o.slug && !/^[a-z0-9-]+$/.test(o.slug)) problems.push(`${n}: slug must be lowercase letters, numbers and dashes`);
  if (o.category && !CATEGORIES.includes(o.category)) problems.push(`${n}: unknown category ${o.category}`);
  if ((o.seo_title || "").length > 60) problems.push(`${n}: seo_title is ${o.seo_title!.length} characters (max 60)`);
  if ((o.seo_description || "").length > 160) problems.push(`${n}: seo_description is ${o.seo_description!.length} characters (max 160)`);
  if ((o.excerpt || "").length > 300) problems.push(`${n}: excerpt is ${o.excerpt!.length} characters (max 300)`);
  if ((o.body || "").split(/\s+/).length < 300) problems.push(`${n}: body is under 300 words`);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`${items.length} articles checked: ${items.map((o) => `${o.slug} (${o.body!.split(/\s+/).length} words)`).join(", ")}`);
if (!confirm) { console.log("Dry run. Add --confirm to publish."); process.exit(0); }

const raw = process.env.DATABASE_URL!.trim();
const mm = /^(postgres(?:ql)?:\/\/)([^:/@]+):(.*)@([^@]+)$/i.exec(raw);
if (!mm) throw new Error("DATABASE_URL is not a postgres URL");
let pw = mm[3]!; try { pw = decodeURIComponent(pw); } catch { /* already plain */ }
const sql = postgres(`${mm[1]}${mm[2]}:${encodeURIComponent(pw)}@${mm[4]}`.replace(/(\.pooler\.supabase\.com):6543/, "$1:5432"), { prepare: false, max: 1, ssl: "require" });

let added = 0, updated = 0;
await sql.begin(async (tx) => {
  for (const o of items) {
    const r = await tx`INSERT INTO articles (slug, title, category, author, excerpt, body, image_url, published_on, featured, seo_title, seo_description, focus_keyword, published)
      VALUES (${o.slug!}, ${o.title!}, ${o.category!}, ${o.author!}, ${o.excerpt!}, ${o.body!}, ${o.image_url || ""}, ${o.published_on || today}, ${Number(o.featured || 0)}, ${o.seo_title!}, ${o.seo_description!}, ${o.focus_keyword || ""}, 1)
      ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category, author = EXCLUDED.author, excerpt = EXCLUDED.excerpt,
        body = EXCLUDED.body, image_url = CASE WHEN EXCLUDED.image_url <> '' THEN EXCLUDED.image_url ELSE articles.image_url END,
        featured = EXCLUDED.featured, seo_title = EXCLUDED.seo_title, seo_description = EXCLUDED.seo_description, focus_keyword = EXCLUDED.focus_keyword,
        published = 1, updated_at = to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')
      RETURNING (xmax = 0) AS fresh`;
    if (r[0]?.fresh) added++; else updated++;
  }
});
await sql.end();
console.log(`${added} added, ${updated} updated. They appear on the site within about 10 minutes.`);
