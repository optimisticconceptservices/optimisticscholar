import "server-only";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { SCHEMA_SQL, SCHEMA_VERSION } from "./schema";
import { seedSampleData, seedTestimonials } from "./seed";

/**
 * One Postgres database for the whole app.
 * - Production: Supabase (DATABASE_URL=postgresql://…), via the `postgres` driver.
 * - Local: PGlite, a real Postgres engine running inside Node (used when DATABASE_URL
 *   is empty or starts with "pglite:"), stored in ~/.optimistic-scholar/pg by default.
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

/**
 * Supabase's pooler runs in transaction mode on port 6543 and session mode on 5432.
 * With the `postgres` driver, transaction mode stalls queries that have no parameters
 * whenever several run at once (verified: ~50% hang until the 2-minute statement timeout).
 * Session mode has no such problem, so a pooler address on 6543 is switched to 5432.
 */
export function preferSessionPooler(url: string) {
  return url.replace(/(\.pooler\.supabase\.com):6543(\/|$)/i, "$1:5432$2");
}

/** Supabase refuses new clients while all its slots are taken; they free up in seconds, so wait and retry. */
async function whenFull<T>(run: () => PromiseLike<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try { return await run(); } catch (e) {
      if (attempt >= 5 || !/EMAXCONN|max clients reached|too many clients/i.test(String(e))) throw e;
      await new Promise((r) => setTimeout(r, attempt * 700 + Math.random() * 600));
    }
  }
}

async function connect(): Promise<Driver> {
  const url = (process.env.DATABASE_URL || "").trim();

  if (/^postgres(ql)?:\/\//i.test(url)) {
    if (url.includes("[YOUR-DATABASE-PASSWORD]") || url.includes("[YOUR-PASSWORD]")) {
      throw new Error("DATABASE_URL still contains the [YOUR-DATABASE-PASSWORD] placeholder. Open .env.local (or your Vercel environment variables) and replace it with your Supabase database password.");
    }
    const { default: postgres } = await import("postgres");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const sql = postgres(preferSessionPooler(safeDbUrl(url)), {
      prepare: false,                       // safe with any Supabase pooler mode
      max: process.env.VERCEL ? 1 : 5,      // serverless: one connection per function instance
      idle_timeout: process.env.VERCEL ? 5 : 20, // hand connections back quickly (session mode holds one per client)
      connect_timeout: 15,
      ssl: local ? false : "require",
      onnotice: () => {},
    });
    return {
      async query(text, params) {
        const debug = process.env.DEBUG_DB === "1";
        const t0 = Date.now();
        const label = text.replace(/\s+/g, " ").slice(0, 60);
        if (debug) console.log(`[db] start ${label}`);
        const rows = await whenFull(() => sql.unsafe(toPg(text), params as never[]));
        if (debug) console.log(`[db] done  ${Date.now() - t0}ms ${label}`);
        return { rows: [...rows] as Record<string, unknown>[], count: rows.count ?? rows.length };
      },
      // A real transaction on one pooled connection: all statements succeed or none do.
      async exec(text) { await sql.begin((tx) => tx.unsafe(text)); },
    };
  }

  // Local database (PGlite). "pglite:memory" = throwaway in-memory database; "pglite:<folder>" = that folder;
  // otherwise ~/.optimistic-scholar/pg, kept OUTSIDE cloud-synced folders (OneDrive/Dropbox syncing
  // half-written database files corrupts them).
  const requested = url.startsWith("pglite:") ? url.slice(7).trim() : "";
  const { PGlite } = await import("@electric-sql/pglite");
  let pg: InstanceType<typeof PGlite>;
  if (requested === "memory") {
    pg = new PGlite();
  } else {
    const dir = requested || join(homedir(), ".optimistic-scholar", "pg");
    mkdirSync(dir, { recursive: true });
    pg = new PGlite(dir);
  }
  await pg.waitReady;
  // Close cleanly when the server stops, so the files are never left half-written.
  const closeDb = () => { pg.close().catch(() => {}).finally(() => process.exit(0)); };
  process.once("SIGINT", closeDb);
  process.once("SIGTERM", closeDb);
  return {
    async query(text, params) {
      const r = await pg.query<Record<string, unknown>>(toPg(text), params);
      return { rows: r.rows, count: r.affectedRows ?? r.rows.length };
    },
    async exec(text) { await pg.transaction((tx) => tx.exec(text)); },
  };
}

async function write(d: Driver, sql: string, args: SqlValue[]) {
  const isInsert = /^\s*INSERT\s/i.test(sql) && !/\bRETURNING\b/i.test(sql);
  const r = await d.query(isInsert ? `${sql} RETURNING id` : sql, args);
  return { rowsAffected: r.count, lastInsertRowid: isInsert ? Number(r.rows[0]?.id ?? 0) : 0 };
}

/**
 * Runs the setup script only when the database is new or behind SCHEMA_VERSION.
 * (Re-running it on every cold start locks tables; on Vercel many functions start at once.)
 */
async function needsSchema(d: Driver) {
  try {
    const r = await d.query("SELECT version FROM schema_meta WHERE id = 1", []);
    return Number(r.rows[0]?.version ?? 0) < SCHEMA_VERSION;
  } catch {
    return true; // schema_meta does not exist yet
  }
}

async function init(d: Driver) {
  if (await needsSchema(d)) await d.exec(SCHEMA_SQL);
  // Sample content is only for local testing: it must be asked for explicitly, and never on the live site
  // (an empty table there is real, e.g. after every listing closed, and must stay empty).
  const live = process.env.VERCEL_ENV === "production" || /supabase\.(co|com)/.test(process.env.DATABASE_URL || "");
  if (process.env.SEED_SAMPLE_DATA === "true" && !live) {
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
