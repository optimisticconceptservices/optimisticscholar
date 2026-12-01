import "server-only";
import { getArticle, getEvent, getOpportunity } from "./data";
import { queryOne, run } from "./db";
import { COLLECTIONS } from "./collections";
import { ARTICLE_SECTIONS } from "./labels";

/**
 * Finds where an unknown address should go (e.g. an old WordPress URL), in order:
 *  1. a redirect saved in the admin;
 *  2. common WordPress patterns (/feed, /category/x, /tag/x, /author/x, /page/2);
 *  3. an article, opportunity or event whose slug matches the last part of the address.
 * Returns null when nothing fits (the page is then a real 404, and logged for the admin).
 */
export const normalisePath = (p: string) => {
  let s = decodeURIComponent(p.split(/[?#]/)[0] || "/").toLowerCase().replace(/\/{2,}/g, "/");
  if (s.length > 1) s = s.replace(/\/+$/, "");
  return s.slice(0, 300);
};

// Probes by bots looking for weaknesses: never redirect or log these.
const NOISE = /\.(php|env|git|aspx?|jsp|cgi|sql|bak|ini|yml|yaml|zip|tar|gz)(\/|$)|wp-admin|wp-login|wp-includes|xmlrpc|\/\.well-known\/(?!security\.txt)|favicon\.ico|apple-touch-icon/;

export async function resolveLegacy(rawPath: string): Promise<string | null> {
  const path = normalisePath(rawPath);
  if (NOISE.test(path)) return null;

  const saved = await queryOne<{ id: number; to_path: string }>("SELECT id, to_path FROM redirects WHERE from_path = ?", [path]);
  if (saved) {
    await run("UPDATE redirects SET hits = hits + 1 WHERE id = ?", [saved.id]);
    return saved.to_path;
  }

  const segs = path.split("/").filter(Boolean);
  const [first, second] = segs;
  if (first === "feed" || first === "rss" || path === "/comments/feed") return "/feed.xml";
  if (first === "page") return "/";
  if (first === "author") return "/about";
  if (first === "tag" && second) return `/articles?q=${encodeURIComponent(second.replace(/-/g, " "))}`;
  if (first === "category" && second) {
    const name = segs.at(-1)!;
    const col = Object.values(COLLECTIONS).find((c) => c.path.slice(1) === name || name.startsWith(c.type));
    if (col) return col.path;
    const sec = Object.values(ARTICLE_SECTIONS).find((s) => name.includes(s.path.slice(1)) || name.includes(s.category));
    return sec ? sec.path : "/articles";
  }

  // Old post address: match the last part against current content (strip .html etc.).
  const slug = (segs.at(-1) || "").replace(/\.(html?|aspx?)$/, "");
  if (slug && slug !== "feed") {
    if (await getArticle(slug)) return `/articles/${slug}`;
    if (await getOpportunity(slug)) return `/opportunities/${slug}`;
    if (await getEvent(slug)) return `/events/${slug}`;
  }
  return null;
}

/** Remembers a missing address so the admin can add a redirect for it. */
export async function logBrokenLink(rawPath: string, referrer: string) {
  const path = normalisePath(rawPath);
  if (NOISE.test(path) || path.startsWith("/admin") || path.startsWith("/_next")) return;
  let ref = "";
  try { ref = referrer ? new URL(referrer).host.replace(/^www\./, "") : ""; } catch { /* ignore */ }
  await run(`INSERT INTO broken_links (path, referrer) VALUES (?, ?)
    ON CONFLICT (path) DO UPDATE SET hits = broken_links.hits + 1, last_seen = to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'),
      referrer = CASE WHEN excluded.referrer <> '' THEN excluded.referrer ELSE broken_links.referrer END
    RETURNING path`, [path, ref]);
}
