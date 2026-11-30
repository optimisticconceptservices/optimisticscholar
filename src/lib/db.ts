import "server-only";
import { mkdirSync } from "node:fs";
import { SCHEMA_SQL } from "./schema";
import { seedSampleData, seedTestimonials } from "./seed";

/**
 * One Postgres database for the whole app.
 * - Production: Supabase (DATABASE_URL=postgresql://…), via the `postgres` driver.
 * - Local: PGlite, a real Postgres engine running inside Node, stored in data/pg
 *   (used when DATABASE_URL is empty or starts with "pglite:").
 * Both run identical SQL, so what works locally works on Supabase.
 */
export type SqlValue = string | number | boolean | null;
type Result = { rows: Record<string, unknown>[]; count: number };
interface Driver { query(sql: string, params: SqlValue[]): Promise<Result>; exec(sql: string): Promise<void> }

/** Current UTC time as "YYYY-MM-DD HH:MM:SS" text, matching how timestamps are stored. */
export const NOW_SQL = "to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS')";

/**
 * Queries are written with `?` (or `?1`, `?2` to reuse a value) placeholders;
 * Postgres wants `$1, $2…`. Skips anything inside quotes.
 */
export function toPg(sql: string) {
  let out = "", n = 0, quote: string | null = null;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i]!;
    if (quote) { out += c; if (c === quote) quote = null; continue; }
    if (c === "'" || c === '"') { quote = c; out += c; continue; }
    if (c === "?") {
      const m = /^\d+/.exec(sql.slice(i + 1));
      if (m) { out += `$${m[0]}`; i += m[0].length; } else out += `$${++n}`;
      continue;
    }
    out += c;
  }
  return out;
}

/**
 * Next.js loads pages and route handlers (sitemap, feeds) as separate bundles, each with its
 * own copy of this module. Keeping the connection on globalThis makes the whole process share
 * one connection pool (and, locally, one PGlite engine — two would not see each other's writes).
 */
const shared = globalThis as unknown as { __osDb?: { driver: Promise<Driver> | null; ready: Promise<void> | null } };
const state = (shared.__osDb ??= { driver: null, ready: null });

/**
 * Passwords often contain characters like # / ? @ that break a connection URL.
 * Re-encode the password part so a password pasted as-is still works.
 */
export function safeDbUrl(url: string) {
  const m = /^(postgres(?:ql)?:\/\/)([^:/@]+):(.*)@([^@]+)$/i.exec(url);
  if (!m) return url;
  let raw = m[3]!;
  try { raw = decodeURIComponent(raw); } catch { /* already raw */ }
  return `${m[1]}${m[2]}:${encodeURIComponent(raw)}@${m[4]}`;
}

async function connect(): Promise<Driver> {
  const url = (process.env.DATABASE_URL || "").trim();

  if (/^postgres(ql)?:\/\//i.test(url)) {
    if (url.includes("[YOUR-DATABASE-PASSWORD]") || url.includes("[YOUR-PASSWORD]")) {
      throw new Error("DATABASE_URL still contains the [YOUR-DATABASE-PASSWORD] placeholder. Open .env.local (or your Vercel environment variables) and replace it with your Supabase database password.");
    }
    const { default: postgres } = await import("postgres");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const sql = postgres(safeDbUrl(url), {
      prepare: false,                       // required by Supabase's connection pooler (Supavisor, transaction mode)
      max: process.env.VERCEL ? 1 : 5,      // serverless: one connection per function instance
      idle_timeout: 20,
      connect_timeout: 15,
      ssl: local ? false : "require",
      onnotice: () => {},
    });
    return {
      async query(text, params) {
        const rows = await sql.unsafe(toPg(text), params as never[]);
        return { rows: [...rows] as Record<string, unknown>[], count: rows.count ?? rows.length };
      },
      async exec(text) { await sql.unsafe(text); },
    };
  }

  const dir = url.startsWith("pglite:") ? url.slice(7) : "data/pg";
  mkdirSync(dir, { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite(dir);
  await pg.waitReady;
  return {
    async query(text, params) {
      const r = await pg.query<Record<string, unknown>>(toPg(text), params);
      return { rows: r.rows, count: r.affectedRows ?? r.rows.length };
    },
    async exec(text) { await pg.exec(text); },
  };
}

async function write(d: Driver, sql: string, args: SqlValue[]) {
  const isInsert = /^\s*INSERT\s/i.test(sql) && !/\bRETURNING\b/i.test(sql);
  const r = await d.query(isInsert ? `${sql} RETURNING id` : sql, args);
  return { rowsAffected: r.count, lastInsertRowid: isInsert ? Number(r.rows[0]?.id ?? 0) : 0 };
}

async function init(d: Driver) {
  await d.exec(SCHEMA_SQL);
  if (process.env.SEED_SAMPLE_DATA !== "false") {
    const count = async (t: string) => Number((await d.query(`SELECT COUNT(*)::int AS n FROM ${t}`, [])).rows[0]?.n ?? 0);
    const exec = async (sql: string, args: SqlValue[]) => { await write(d, sql, args); };
    if ((await count("opportunities")) === 0) await seedSampleData(exec);
    if ((await count("testimonials")) === 0) await seedTestimonials(exec);
  }
}

async function getDriver(): Promise<Driver> {
  if (!state.driver) state.driver = connect().catch((e) => { state.driver = null; throw e; });
  const d = await state.driver;
  if (!state.ready) state.ready = init(d).catch((e) => { state.ready = null; throw e; });
  await state.ready;
  return d;
}

/** Run a query and return plain objects. */
export async function query<T>(sql: string, args: SqlValue[] = []): Promise<T[]> {
  return (await (await getDriver()).query(sql, args)).rows as T[];
}

export async function queryOne<T>(sql: string, args: SqlValue[] = []): Promise<T | null> {
  return (await query<T>(sql, args))[0] ?? null;
}

/** Run a write. INSERTs return the new row's id as `lastInsertRowid`. */
export async function run(sql: string, args: SqlValue[] = []) {
  return write(await getDriver(), sql, args);
}
