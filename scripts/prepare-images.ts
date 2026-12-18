/**
 * Prepares blog images you generated (from the prompts in an article brief) for the site.
 *
 *   node --experimental-strip-types --no-warnings scripts/prepare-images.ts <folder> <article-slug>
 *
 * Put the images in <folder>, named after the prompt they answer: hero.png, 1-step-one.png, …
 * Each one is cropped and resized for the web, metadata stripped (no camera/GPS/AI tags), and saved
 * to public/images/articles/<slug>/. The hero becomes 1600×900 (16:9, large enough for Google
 * Discover); the others keep their shape, 1400px wide at most. The script prints the paths to
 * paste into the article's "Image link" field and body.
 */
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import sharp from "sharp";

const [folder, slug] = process.argv.slice(2);
if (!folder || !slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error("Usage: scripts/prepare-images.ts <folder> <article-slug>");
  process.exit(1);
}

const out = join("public", "images", "articles", slug);
mkdirSync(out, { recursive: true });
const files = readdirSync(folder).filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f)).sort();
if (!files.length) { console.error(`No images in ${folder}`); process.exit(1); }

for (const f of files) {
  const name = basename(f, extname(f)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const hero = name === "hero" || name.startsWith("hero-");
  const img = sharp(join(folder, f)).rotate();
  const resized = hero
    ? img.resize(1600, 900, { fit: "cover", position: "attention" })
    : img.resize({ width: 1400, withoutEnlargement: true });
  const dest = join(out, `${name}.jpg`);
  const info = await resized.flatten({ background: "#ffffff" }).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toFile(dest);
  const kb = Math.round(statSync(dest).size / 1024);
  const url = `/images/articles/${slug}/${name}.jpg`;
  console.log(`${hero ? "HERO " : "     "}${url}  ${info.width}×${info.height}  ${kb} KB`);
  if (!hero) console.log(`      ![DESCRIBE THE IMAGE FOR SCREEN READERS](${url})`);
}
console.log(`\nSet the article's "Image link" to the HERO path above (as a full https:// link once the site is on its domain).`);
