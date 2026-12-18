/**
 * Step 4 of the WordPress import: put the cleaned posts into the database.
 *
 *   npm run wp:load                                   local test database (default)
 *   npm run wp:load -- --db=pglite:<folder>           a specific local PGlite folder
 *   npm run wp:load -- --db=supabase --confirm        the live Supabase database (DATABASE_URL in .env.local)
 *
 * Options:
 *   --publish   make the posts visible straight away (default: saved as drafts to review in the admin)
 *   --update    overwrite rows this import created before (matched by slug); otherwise existing slugs are left alone
 *
 * Safe to run more than once. Inserts run in one transaction: all rows go in, or none do.
 */
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { SCHEMA_SQL } from "../../src/lib/schema.ts";

const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k!, v ?? "1"]; }));
const target = args.get("db") ?? `pglite:${join(homedir(), ".optimistic-scholar", "wp-preview")}`;
const publish = args.has("publish") ? 1 : 0;
const update = args.has("update");

if (!existsSync(".wp-import/clean.json")) { console.error("Run `npm run wp:clean` first."); process.exit(1); }
const data = JSON.parse(readFileSync(".wp-import/clean.json", "utf8")) as {
  rows: Record<string, unknown>[]; redirects: { from: string; to: string }[];
};

type Exec = (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
let execMany: (sql: string) => Promise<void> = async () => {};
let exec: Exec, close: () => Promise<void>, tx: (fn: (q: Exec) => Promise<void>) => Promise<void>;
const pgSql = (s: string) => { let n = 0; return s.replace(/\?/g, () => `$${++n}`); };

if (target === "supabase") {
  if (!args.has("confirm")) { console.error("Writing to the live database needs --confirm."); process.exit(1); }
  const raw = (process.env.DATABASE_URL || "").trim();
  if (!/^postgres(ql)?:\/\//.test(raw)) { console.error("DATABASE_URL is not a Postgres address (run with: node --env-file=.env.local …)."); process.exit(1); }
  // Same address handling as src/lib/db.ts: encode the password, use the session pooler.
  const m = /^(postgres(?:ql)?:\/\/)([^:/@]+):(.*)@([^@]+)$/i.exec(raw);
  let url = raw;
  if (m) { let pw = m[3]!; try { pw = decodeURIComponent(pw); } catch { /* raw */ } url = `${m[1]}${m[2]}:${encodeURIComponent(pw)}@${m[4]}`; }
  url = url.replace(/(\.pooler\.supabase\.com):6543(\/|$)/i, "$1:5432$2");
  console.log(`Target: Supabase (${new URL(url).host})`);
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { prepare: false, max: 1, ssl: "require", onnotice: () => {} });
  exec = async (s, p = []) => ({ rows: [...(await sql.unsafe(pgSql(s), p as never[]))] as Record<string, unknown>[] });
  tx = async (fn) => { await sql.begin(async (t) => fn(async (s, p = []) => ({ rows: [...(await t.unsafe(pgSql(s), p as never[]))] as Record<string, unknown>[] }))); };
  close = () => sql.end();
} else {
  const dir = target.replace(/^pglite:/, "");
  console.log(`Target: local test database (${dir})`);
  mkdirSync(dir, { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite(dir);
  await pg.waitReady;
  exec = async (s, p = []) => ({ rows: (await pg.query<Record<string, unknown>>(pgSql(s), p)).rows });
  tx = async (fn) => { await pg.transaction(async (t) => fn(async (s, p = []) => ({ rows: (await t.query<Record<string, unknown>>(pgSql(s), p)).rows }))); };
  execMany = async (s) => { await pg.transaction(async (t) => { await t.exec(s); }); };
  close = () => pg.close();
}

const hasTables = (await exec("SELECT to_regclass('public.articles') AS t")).rows[0]?.t;
if (!hasTables) {
  if (target === "supabase") { console.error("The articles table is missing: open the website once so it creates its tables, then run again."); process.exit(1); }
  await execMany(SCHEMA_SQL);
}

const ARTICLE = ["slug", "title", "category", "excerpt", "body", "author", "image_url", "published_on", "seo_description", "noindex", "created_at", "updated_at"];
const OPPORTUNITY = ["slug", "title", "type", "provider", "country", "level", "funding", "amount", "deadline", "summary", "body", "official_url", "image_url", "seo_description", "noindex", "created_at", "updated_at"];
let inserted = 0, updated = 0, kept = 0, redirects = 0;

await tx(async (q) => {
  for (const r of data.rows) {
    const table = r.kind === "article" ? "articles" : "opportunities";
    const cols = [...(r.kind === "article" ? ARTICLE : OPPORTUNITY), "published"];
    const vals = cols.map((c) => (c === "published" ? publish : r[c] ?? (c === "deadline" ? null : "")));
    const set = cols.filter((c) => c !== "slug" && c !== "created_at" && c !== "published").map((c) => `${c} = EXCLUDED.${c}`).join(", ");
    const res = await q(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})
      ON CONFLICT (slug) DO ${update ? `UPDATE SET ${set}` : "NOTHING"} RETURNING (xmax = 0) AS fresh`, vals);
    if (!res.rows.length) kept++; else if (res.rows[0]!.fresh) inserted++; else updated++;
  }
  for (const r of data.redirects) {
    const res = await q("INSERT INTO redirects (from_path, to_path) VALUES (?, ?) ON CONFLICT (from_path) DO NOTHING RETURNING id", [r.from, r.to]);
    redirects += res.rows.length;
  }
});

console.log(`${inserted} added, ${updated} updated, ${kept} left as they were (slug already exists), ${redirects} redirects added.`);
console.log(publish ? "Posts are published." : "Posts are saved as drafts: review and publish them in the admin.");
await close();
