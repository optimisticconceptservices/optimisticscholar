/**
 * Deletes the built-in sample content from a database (their reopen alerts go with them).
 *
 *   node --env-file=.env.local --experimental-strip-types scripts/remove-samples.ts            (shows what would go)
 *   node --env-file=.env.local --experimental-strip-types scripts/remove-samples.ts --confirm  (deletes it)
 *
 * Only rows the site itself seeded are matched: the title says "(Sample)", or the slug starts with
 * "sample-" and the title or role says "sample". Real content is never touched.
 */
const confirm = process.argv.includes("--confirm");
const raw = (process.env.DATABASE_URL || "").trim();
if (!/^postgres(ql)?:\/\//.test(raw)) { console.error("DATABASE_URL must be a Postgres address."); process.exit(1); }
const m = /^(postgres(?:ql)?:\/\/)([^:/@]+):(.*)@([^@]+)$/i.exec(raw);
let url = raw;
if (m) { let pw = m[3]!; try { pw = decodeURIComponent(pw); } catch { /* raw */ } url = `${m[1]}${m[2]}:${encodeURIComponent(pw)}@${m[4]}`; }
url = url.replace(/(\.pooler\.supabase\.com):6543(\/|$)/i, "$1:5432$2");

const { default: postgres } = await import("postgres");
const sql = postgres(url, { prepare: false, max: 1, ssl: "require", onnotice: () => {} });
const TABLES: [string, string][] = [["opportunities", "title"], ["articles", "title"], ["events", "title"], ["testimonials", "title || ' ' || role"]];
let total = 0;
await sql.begin(async (tx) => {
  for (const [table, label] of TABLES) {
    const where = `((${label}) ILIKE '%(sample%' OR (slug LIKE 'sample-%' AND (${label}) ILIKE '%sample%'))`;
    const rows = await tx.unsafe(`SELECT slug, title FROM ${table} WHERE ${where}`);
    for (const r of rows) console.log(`${table}: ${r.title} (${r.slug})`);
    total += rows.length;
    if (confirm && rows.length) {
      await tx.unsafe(`DELETE FROM ${table} WHERE ${where}`);
    }
  }
});
console.log(confirm ? `Deleted ${total} sample rows.` : `${total} sample rows found. Run again with --confirm to delete them.`);
await sql.end();
