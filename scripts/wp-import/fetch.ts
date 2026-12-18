/**
 * Step 1 of the WordPress import: download the old site's public content.
 *
 *   npm run wp:fetch                       (default site: https://optimisticscholar.com)
 *   npm run wp:fetch -- https://other.site
 *
 * Saves raw JSON to .wp-import/raw/ (gitignored). Only public, published content is
 * read through the WordPress REST API: no login, no user accounts, no comments.
 * Drafts and private posts need the cPanel database backup instead.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SITE = (process.argv[2] || "https://optimisticscholar.com").replace(/\/+$/, "");
const OUT = ".wp-import/raw";
const UA = "OptimisticScholar-Importer/1.0";

async function getJson(url: string, tries = 4): Promise<{ data: unknown; totalPages: number }> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(90_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return { data: await r.json(), totalPages: Number(r.headers.get("x-wp-totalpages") || 1) };
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 2000 * i));
    }
  }
}

async function all(endpoint: string, params = "") {
  const items: unknown[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const { data, totalPages } = await getJson(`${SITE}/wp-json/wp/v2/${endpoint}?per_page=50&page=${page}${params}`);
    pages = totalPages;
    items.push(...(data as unknown[]));
    process.stdout.write(`\r${endpoint}: ${items.length}`);
  }
  process.stdout.write("\n");
  return items;
}

mkdirSync(OUT, { recursive: true });
const save = (name: string, data: unknown) => writeFileSync(join(OUT, `${name}.json`), JSON.stringify(data, null, 1));

// _embed brings each post's featured image and author display name along with it.
save("posts", await all("posts", "&_embed=wp:featuredmedia,author,wp:term&status=publish"));
save("pages", await all("pages", "&_fields=id,slug,link,title,date,modified"));
save("categories", await all("categories", "&_fields=id,slug,name,count,parent"));
save("tags", await all("tags", "&_fields=id,slug,name,count"));
save("meta", { site: SITE, fetched_at: new Date().toISOString() });
console.log(`Saved to ${OUT}/. Next: npm run wp:clean`);
