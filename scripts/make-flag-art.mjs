/**
 * Makes the country artwork used by the opportunity graphics and cards: every flag as softly waving
 * cloth, plus dot maps for "Africa" and "Worldwide". Only needed again if a flag changes.
 *
 *   node scripts/make-flag-art.mjs <folder with node_modules holding flag-icons, world-atlas, topojson-client, d3-geo>
 *
 * Writes public/images/flags/<code>-wd.jpg (1080×660) and <code>-sq.jpg (700×700), and africa-bn.jpg (1080×436).
 * Flags: flag-icons (MIT). Map shapes: Natural Earth (public domain).
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import sharp from "sharp";

const assets = resolve(process.argv[2] || ".");
const only = process.argv[3]?.split(",");
const need = createRequire(join(assets, "package.json"));
const OUT = join("public", "images", "flags");
mkdirSync(OUT, { recursive: true });
sharp.concurrency(1);

const jpg = (buf, w, h, name) => sharp(buf, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 80, mozjpeg: true }).toFile(join(OUT, `${name}.jpg`));

/** Cloth: slide each pixel along overlapping waves and light it by the slope of the fold. */
function wave(src, sw, sh, w, h) {
  const out = Buffer.alloc(w * h * 3);
  const mx = (sw - w) / 2, my = (sh - h) / 2;
  const T = Math.PI * 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, k = w / h;
    const p1 = T * (1.35 * k * u + 0.42 * v + 0.12), p2 = T * (2.3 * k * u - 0.55 * v + 0.6), p3 = T * (0.6 * k * u + 0.9 * v);
    const dy = h * (0.020 * Math.sin(p1) + 0.007 * Math.sin(p2) + 0.010 * Math.sin(p3));
    const dx = h * (0.008 * Math.cos(p1) + 0.004 * Math.cos(p2));
    const fold = 0.62 * Math.cos(p1) + 0.30 * Math.cos(p2) + 0.22 * Math.cos(p3);
    let light = 1 + 0.17 * fold;
    const shine = Math.max(0, fold - 0.55) ** 2 * 70;          // soft highlight on the crest
    light += (((x * 7 + y * 13) % 5) - 2) * 0.0035;             // hint of weave
    const fx = Math.min(sw - 1.001, Math.max(0, x + mx + dx)), fy = Math.min(sh - 1.001, Math.max(0, y + my + dy));
    const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, i = (y0 * sw + x0) * 3, j = i + sw * 3, o = (y * w + x) * 3;
    for (let c = 0; c < 3; c++) {
      const p = (src[i + c] * (1 - ax) + src[i + 3 + c] * ax) * (1 - ay) + (src[j + c] * (1 - ax) + src[j + 3 + c] * ax) * ay;
      out[o + c] = Math.min(255, Math.max(0, (p * 0.93 + 6) * light + shine));
    }
  }
  return out;
}

async function flag(code) {
  const dir = join(assets, "node_modules", "flag-icons", "flags");
  // Wide: trim a little top and bottom and stretch a little, so no stripe is lost and emblems keep their shape.
  const base = await sharp(join(dir, "4x3", `${code}.svg`), { density: 170 }).resize(1120, 840, { fit: "fill" }).flatten({ background: "#fff" }).toBuffer();
  const wd = await sharp(base).extract({ left: 0, top: 36, width: 1120, height: 768 }).resize(1120, 700, { fit: "fill" }).removeAlpha().raw().toBuffer();
  await jpg(wave(wd, 1120, 700, 1080, 660), 1080, 660, `${code}-wd`);
  const sq = await sharp(join(dir, "1x1", `${code}.svg`), { density: 170 }).resize(730, 730, { fit: "fill" }).flatten({ background: "#fff" }).removeAlpha().raw().toBuffer();
  await jpg(wave(sq, 730, 730, 700, 700), 700, 700, `${code}-sq`);
}

async function maps() {
  const { feature } = need("topojson-client");
  const box = {}; // the browser builds, loaded into a plain object
  for (const lib of ["d3-array", "d3-geo"]) new Function("self", "globalThis", readFileSync(join(assets, `node_modules/${lib}/dist/${lib}.min.js`), "utf8")).call(box, box, box);
  const geo = box.d3;
  const topo = JSON.parse(readFileSync(join(assets, "node_modules/world-atlas/countries-110m.json"), "utf8"));
  const all = feature(topo, topo.objects.countries);
  const AF = new Set("012 024 072 108 120 132 140 148 174 175 178 180 204 226 231 232 262 266 270 288 324 384 404 426 430 434 450 454 466 478 480 504 508 516 562 566 624 646 678 686 690 694 706 710 716 728 729 732 748 768 788 800 818 834 854 894".split(" "));
  const isAf = (f) => AF.has(f.id) || ["Somaliland", "W. Sahara"].includes(f.properties.name);
  const africa = { type: "FeatureCollection", features: all.features.filter(isAf) };
  for (const [size, w, h] of [["wd", 1080, 660], ["sq", 700, 700], ["bn", 1080, 436]]) {
    for (const kind of size === "bn" ? ["africa"] : ["africa", "world"]) {
      const wide = size === "wd";
      const proj = kind === "africa"
        ? geo.geoMercator().fitExtent(size === "bn" ? [[430, 12], [900, 372]] : wide ? [[300, 20], [980, 640]] : [[110, 40], [670, 660]], africa)
        : geo.geoOrthographic().rotate([-12, -14]).scale(wide ? 360 : 320).translate(wide ? [700, 350] : [390, 350]).clipAngle(90);
      const path = geo.geoPath(proj), land = path(kind === "africa" ? africa : all);
      const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><path d="${land}" fill="#fff"/></svg>`)).greyscale().raw().toBuffer();
      const step = size === "bn" ? 10 : kind === "africa" ? 15 : 13;
      let dots = "";
      for (let r = 0, y = step / 2; y < h; y += step * 0.87, r++) for (let x = (r % 2) * step / 2; x < w; x += step) {
        const on = mask[(y | 0) * w + Math.min(w - 1, x | 0)] > 128;
        if (!on) continue;
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(step * 0.4).toFixed(1)}" fill="#ffc845"/>`;
      }
      const [cx, cy] = kind === "world" ? proj.translate() : [w * 0.6, h * 0.5];
      const R = kind === "world" ? proj.scale() : 0;
      const globe = R ? `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#g)"/><path d="${path(geo.geoGraticule10())}" fill="none" stroke="#fff" stroke-opacity=".1"/><circle cx="${cx}" cy="${cy}" r="${R + 8}" fill="none" stroke="#8fb2ff" stroke-opacity=".35" stroke-width="2"/>` : "";
      const lines = kind === "africa" ? `<path d="${land}" fill="#ffd166" fill-opacity=".10" stroke="#ffd166" stroke-opacity=".35"/>` : "";
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
        <radialGradient id="b" cx="62%" cy="40%" r="85%"><stop offset="0" stop-color="#2a5bd0"/><stop offset=".55" stop-color="#13348f"/><stop offset="1" stop-color="#0a1f66"/></radialGradient>
        <radialGradient id="g" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#3f74ea"/><stop offset="1" stop-color="#0c2473"/></radialGradient></defs>
        <rect width="100%" height="100%" fill="url(#b)"/>${globe}${lines}${dots}</svg>`;
      await sharp(Buffer.from(svg)).jpeg({ quality: 84, mozjpeg: true }).toFile(join(OUT, `${kind}-${size}.jpg`));
    }
  }
}

const codes = readdirSync(join(assets, "node_modules/flag-icons/flags/4x3")).map((f) => f.replace(".svg", "")).filter((c) => /^[a-z]{2}$/.test(c) && c !== "xx" && (!only || only.includes(c)));
if (!only || only.includes("maps")) await maps();
const queue = [...codes];
await Promise.all(Array.from({ length: Math.max(2, Math.min(6, cpus().length - 2)) }, async () => { for (let c; (c = queue.shift()); ) await flag(c); }));
console.log(`${codes.length} flags written to ${OUT}`);
