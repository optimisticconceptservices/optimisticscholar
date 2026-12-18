/**
 * Step 3 of the WordPress import: copy the old site's images into this site.
 *
 *   npm run wp:media
 *
 * Every image the imported posts use (listed in .wp-import/clean.json) is saved to
 * public/wp-content/uploads/… — the same path it had on WordPress. Once the domain points
 * to this site, https://optimisticscholar.com/wp-content/uploads/… keeps working, so no
 * image breaks and Google Images keeps its listings. Files already copied are skipped.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const { media } = JSON.parse(readFileSync(".wp-import/clean.json", "utf8")) as { media: string[] };
const OK_TYPE = /^(image\/(jpeg|png|gif|webp|avif|svg\+xml)|application\/pdf)/;
const failed: string[] = [];
let done = 0, bytes = 0, skipped = 0;

async function copy(url: string) {
  const path = decodeURIComponent(new URL(url).pathname);
  if (!path.startsWith("/wp-content/uploads/") || path.includes("..")) { failed.push(`${url} (unexpected path)`); return; }
  const dest = join("public", path);
  if (existsSync(dest)) { skipped++; bytes += statSync(dest).size; return; }
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "OptimisticScholar-Importer/1.0" }, signal: AbortSignal.timeout(60_000) });
      const type = r.headers.get("content-type") || "";
      if (r.status === 404) { failed.push(`${url} (404)`); return; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      if (!OK_TYPE.test(type)) { failed.push(`${url} (${type || "no type"})`); return; }
      const buf = Buffer.from(await r.arrayBuffer());
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, buf);
      bytes += buf.length;
      return;
    } catch (e) {
      if (attempt === 4) failed.push(`${url} (${(e as Error).message})`);
      else await new Promise((res) => setTimeout(res, 1500 * attempt));
    }
  }
}

// Remove copies no longer used (for example images of posts that are now left out).
const wanted = new Set(media.map((u) => join("public", decodeURIComponent(new URL(u).pathname))));
let removed = 0;
const prune = (dir: string) => {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { prune(p); if (!readdirSync(p).length) rmSync(p, { recursive: true }); }
    else if (!wanted.has(p)) { rmSync(p); removed++; }
  }
};
prune(join("public", "wp-content", "uploads"));
if (removed) console.log(`Removed ${removed} images no longer used.`);

const queue = [...media];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let u = queue.shift(); u; u = queue.shift()) {
    await copy(u);
    process.stdout.write(`\r${++done}/${media.length} images`);
  }
}));
console.log(`\n${(bytes / 1024 / 1024).toFixed(1)} MB in public/wp-content/uploads (${skipped} already there).`);
if (failed.length) {
  writeFileSync(".wp-import/media-failed.txt", failed.join("\n"));
  console.log(`${failed.length} could not be copied — see .wp-import/media-failed.txt (run again to retry).`);
}
