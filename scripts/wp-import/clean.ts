/**
 * Step 2 of the WordPress import: clean, sanitise and sort the downloaded posts.
 *
 *   npm run wp:clean
 *
 * Reads .wp-import/raw/ (from wp:fetch) and scripts/wp-import/overrides.json, and writes:
 *   .wp-import/clean.json    rows ready for wp:load
 *   .wp-import/review.html   one line per post: where it goes, and anything to check
 *
 * Cleaning:
 *   - WordPress HTML becomes the site's Markdown. Only headings, paragraphs, lists, quotes,
 *     tables, bold/italic, links and images survive; scripts, iframes, buttons, inline styles,
 *     classes and pasted-in ChatGPT markup are dropped. Links keep only http(s)/mailto targets.
 *   - Text: HTML entities decoded, broken characters repaired (â€™ → ’), invisible characters
 *     and non-breaking spaces removed, whitespace tidied, tracking parameters stripped from links.
 *   - Images on temporary or dead hosts (ChatGPT, signed S3 links, Adobe short links) are removed.
 *   - "Join our WhatsApp" / "Share this" lines are removed.
 *   - Duplicate posts (same title) are merged into the newest; the old address is redirected.
 *   - Not imported: comments, WordPress user accounts, emails, plugin data.
 * Sorting: single scholarship / fellowship / job / internship posts become opportunities;
 * everything else becomes an article in Research, Knowledge or Learning. Past event posts
 * become articles (the events list is for upcoming events).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import nhp from "node-html-parser";
import type { HTMLElement, Node } from "node-html-parser";

const RAW = ".wp-import/raw";
const read = <T>(name: string): T => JSON.parse(readFileSync(`${RAW}/${name}.json`, "utf8")) as T;
if (!existsSync(`${RAW}/posts.json`)) { console.error("Run `npm run wp:fetch` first."); process.exit(1); }

type WpTerm = { id: number; slug: string; name: string };
type WpPost = {
  id: number; slug: string; link: string; date: string; modified: string;
  title: { rendered: string }; content: { rendered: string }; excerpt: { rendered: string };
  categories: number[]; tags: number[];
  _embedded?: { author?: { name?: string; slug?: string }[]; "wp:featuredmedia"?: { source_url?: string; alt_text?: string; media_details?: { sizes?: Record<string, { source_url: string; width: number }> } }[] };
};
type Override = { keep?: boolean; as?: "article" | "opportunity"; category?: string; type?: string; level?: string; funding?: string; provider?: string; country?: string; deadline?: string; official_url?: string; skip?: string; noindex?: boolean; title?: string };

const posts = read<WpPost[]>("posts");
const cats = new Map(read<WpTerm[]>("categories").map((c) => [c.id, c.slug]));
const tagNames = new Map(read<WpTerm[]>("tags").map((t) => [t.id, t.name]));
const meta = read<{ site: string }>("meta");
const OWN_HOST = new URL(meta.site).host.replace(/^www\./, "");
const overrides = JSON.parse(readFileSync("scripts/wp-import/overrides.json", "utf8")) as { authors: Record<string, string>; posts: Record<string, Override> };

// ── Text clean-up ────────────────────────────────────────────────────────────
const MOJIBAKE: [RegExp, string][] = [[/â€™/g, "’"], [/â€˜/g, "‘"], [/â€œ/g, "“"], [/â€\u009d|â€/g, "”"], [/â€“/g, "–"], [/â€”/g, "—"], [/â€¦/g, "…"], [/Â /g, " "], [/Â/g, ""], [/Ã©/g, "é"], [/Ã¨/g, "è"], [/Ã¶/g, "ö"], [/Ã¼/g, "ü"], [/Ã¤/g, "ä"]];
const tidy = (s: string) => {
  let t = s;
  for (const [re, to] of MOJIBAKE) t = t.replace(re, to);
  return t.replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, "").replace(/\uFFFD/g, "").replace(/[ \t]+/g, " ");
};
const decode = (html: string) => tidy(nhp.parse(html).text).replace(/\s+/g, " ").trim();
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, "")}…`);

// ── Links and images ─────────────────────────────────────────────────────────
const SOCIAL = /(^|\.)(whatsapp\.com|wa\.me|t\.me|telegram\.me|facebook\.com|fb\.me|twitter\.com|x\.com|instagram\.com|linkedin\.com|youtube\.com|youtu\.be|tiktok\.com)$/i;
const TEMP_IMAGE_HOST = /oaiusercontent\.com|^to\.adobe\.com$|firefly|chatgpt\.com/i;
const isOwn = (u: URL) => u.host.replace(/^www\./, "") === OWN_HOST;

function cleanHref(href: string | undefined): string | null {
  if (!href) return null;
  const h = tidy(href).trim();
  if (/^mailto:/i.test(h)) return h;
  let u: URL;
  try { u = new URL(h, meta.site); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|mc_|ref$)/i.test(k)) u.searchParams.delete(k);
  if (isOwn(u)) {
    if (u.pathname.startsWith("/wp-content/")) return `https://${OWN_HOST}${u.pathname}`;
    return u.pathname + u.search + u.hash; // relative: becomes a link inside the new site (old paths redirect)
  }
  return u.toString();
}

function cleanImage(src: string | undefined): string | null {
  if (!src) return null;
  let u: URL;
  try { u = new URL(tidy(src).trim(), meta.site); } catch { return null; }
  if (u.protocol !== "https:" && !(u.protocol === "http:" && isOwn(u))) return null;
  if (!/\.(jpe?g|png|gif|webp|avif|svg)$/i.test(u.pathname) && isOwn(u)) return null; // e.g. a video used as an image
  if (TEMP_IMAGE_HOST.test(u.host) || u.searchParams.has("X-Amz-Signature") || u.searchParams.has("se")) return null;
  if (isOwn(u)) return `https://${OWN_HOST}${u.pathname}`;
  return u.toString();
}

// ── HTML → Markdown ──────────────────────────────────────────────────────────
type Seg = { t: "text"; s: string } | { t: "img"; alt: string; src: string };
type Ctx = { media: Set<string>; dropped: string[]; links: { href: string; text: string }[] };
const DROP = new Set(["script", "style", "iframe", "noscript", "button", "form", "input", "select", "textarea", "svg", "canvas", "video", "audio", "object", "embed", "nav", "footer", "header", "aside"]);
const BLOCK = new Set(["p", "div", "section", "article", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "table", "figure", "hr", "pre", "main", "dl", "dt", "dd"]);
const tag = (n: Node) => ((n as HTMLElement).rawTagName || "").toLowerCase();
const isEl = (n: Node) => n.nodeType === 1;

function inline(n: Node, ctx: Ctx, style = { b: false, i: false }): Seg[] {
  if (n.nodeType === 3) return [{ t: "text", s: tidy(n.text).replace(/\s+/g, " ") }];
  if (!isEl(n)) return [];
  const el = n as HTMLElement;
  const name = tag(el);
  if (DROP.has(name)) { if (name === "iframe") ctx.dropped.push("embedded frame"); return []; }
  if (name === "br") return [{ t: "text", s: "\n" }];
  if (name === "img") {
    const src = cleanImage(el.getAttribute("src"));
    if (!src) { ctx.dropped.push(`image ${el.getAttribute("src")?.slice(0, 60)}`); return []; }
    if (src.includes(`${OWN_HOST}/wp-content/`)) ctx.media.add(src);
    return [{ t: "img", alt: tidy(el.getAttribute("alt") || "").replace(/[[\]]/g, "").trim(), src }];
  }
  const kids = () => el.childNodes.flatMap((c) => inline(c, ctx, style));
  if (name === "a") {
    const href = cleanHref(el.getAttribute("href"));
    const inner = el.childNodes.flatMap((c) => inline(c, ctx, { b: true, i: true })); // no ** inside link text
    if (inner.some((s) => s.t === "img") || !href) return inner;
    const text = inner.map((s) => (s.t === "text" ? s.s : "")).join("").replace(/\s+/g, " ").trim().replace(/[[\]]/g, "");
    if (!text) return [];
    ctx.links.push({ href, text });
    return [{ t: "text", s: `[${text}](${href})` }];
  }
  const wrap = (mark: string, key: "b" | "i") => {
    if (style[key]) return kids();
    const inner = el.childNodes.flatMap((c) => inline(c, ctx, { ...style, [key]: true }));
    const text = inner.map((s) => (s.t === "text" ? s.s : "")).join("");
    // Markdown links can't sit inside bold/italic in the site's renderer: keep the link, drop the emphasis.
    if (inner.some((s) => s.t === "img") || /\]\(/.test(text) || !text.trim()) return inner;
    const lead = /^\s*/.exec(text)![0], trail = /\s*$/.exec(text)![0];
    return [{ t: "text" as const, s: `${lead}${mark}${text.trim().replace(/\*/g, "")}${mark}${trail}` }];
  };
  if (name === "strong" || name === "b") return wrap("**", "b");
  if (name === "em" || name === "i") return wrap("*", "i");
  return kids();
}

/** Turns inline segments into Markdown blocks: text paragraphs, with images on their own lines. */
function segsToBlocks(segs: Seg[], prefix = ""): string[] {
  const out: string[] = [];
  let buf = "";
  const flush = () => {
    for (const line of buf.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean)) {
      if (/^\*\*\s*\*\*$|^[*\s]+$/.test(line)) continue;
      out.push(prefix + line);
    }
    buf = "";
  };
  for (const s of segs) {
    if (s.t === "text") buf += s.s;
    else { flush(); out.push(`![${s.alt}](${s.src})`); }
  }
  flush();
  return out;
}

function blocks(n: Node, ctx: Ctx, out: string[]) {
  if (n.nodeType === 3) { out.push(...segsToBlocks(inline(n, ctx))); return; }
  if (!isEl(n)) return;
  const el = n as HTMLElement;
  const name = tag(el);
  if (DROP.has(name)) { if (name === "iframe") ctx.dropped.push("embedded frame"); return; }
  const plain = (x: Node) => segsToBlocks(inline(x, ctx)).join(" ").replace(/\*\*/g, "").trim();

  if (/^h[1-6]$/.test(name)) {
    const level = Math.min(4, Math.max(2, Number(name[1]))); // h1/h2 → ##, h3 → ###, h4–h6 → ####
    const text = plain(el).replace(/^#+\s*/, "").replace(/\s*:\s*$/, "");
    if (text) out.push(`${"#".repeat(level)} ${text}`);
    return;
  }
  if (name === "hr") { out.push("---"); return; }
  if (name === "ul" || name === "ol") {
    let i = 1;
    // The site's lists are one level deep, so nested items are folded into their parent item.
    const itemText = (li: HTMLElement): { text: string; imgs: string[] } => {
      const own = li.childNodes.filter((c) => !(isEl(c) && (tag(c) === "ul" || tag(c) === "ol")));
      const lines = segsToBlocks(own.flatMap((c) => inline(c, ctx)));
      const imgs = lines.filter((l) => l.startsWith("!["));
      let text = lines.filter((l) => !l.startsWith("![")).join(" ").trim();
      const subs = (li.childNodes.filter((c) => isEl(c) && (tag(c) === "ul" || tag(c) === "ol")) as HTMLElement[])
        .flatMap((sub) => (sub.childNodes.filter((c) => isEl(c) && tag(c) === "li") as HTMLElement[]).map(itemText));
      const parts = subs.map((x) => x.text.replace(/[.;]\s*$/, "")).filter(Boolean);
      if (parts.length) text = `${text.replace(/[:;]?\s*$/, ":")} ${parts.join("; ")}.`.trim();
      return { text, imgs: [...imgs, ...subs.flatMap((x) => x.imgs)] };
    };
    const walk = (list: HTMLElement) => {
      for (const li of list.childNodes.filter((c) => isEl(c) && tag(c) === "li") as HTMLElement[]) {
        const { text, imgs } = itemText(li);
        if (text) out.push(`${name === "ol" ? `${i++}.` : "-"} ${text}`);
        out.push(...imgs);
      }
    };
    walk(el);
    out.push("");
    return;
  }
  if (name === "blockquote") {
    const lines = segsToBlocks(el.childNodes.flatMap((c) => inline(c, ctx)));
    for (const l of lines) out.push(l.startsWith("![") ? l : `> ${l}`);
    out.push("");
    return;
  }
  if (name === "table") {
    const rows = (el.querySelectorAll("tr") as HTMLElement[]).map((tr) =>
      (tr.childNodes.filter((c) => isEl(c) && /^t[hd]$/.test(tag(c))) as HTMLElement[]).map((td) => segsToBlocks(inline(td, ctx)).filter((l) => !l.startsWith("![")).join(" ").replace(/\|/g, "/").trim()));
    const width = Math.max(0, ...rows.map((r) => r.length));
    if (!width) return;
    const fix = (r: string[]) => `| ${Array.from({ length: width }, (_, k) => r[k] ?? "").join(" | ")} |`;
    out.push("", fix(rows[0]!), `|${" --- |".repeat(width)}`, ...rows.slice(1).map(fix), "");
    return;
  }
  if (name === "figure") {
    const cap = el.querySelector("figcaption");
    const capText = cap ? plain(cap) : "";
    for (const img of el.querySelectorAll("img") as HTMLElement[]) {
      const seg = inline(img, ctx)[0];
      if (seg?.t === "img") out.push(`![${seg.alt || capText.replace(/[[\]]/g, "")}](${seg.src})`);
    }
    if (!el.querySelector("img") && capText) out.push(capText);
    return;
  }
  if (name === "figcaption") return;
  // Containers: if they hold block children, walk them; otherwise treat as one paragraph.
  if (el.childNodes.some((c) => isEl(c) && BLOCK.has(tag(c)))) {
    let run: Node[] = [];
    const flushRun = () => { if (run.length) out.push(...segsToBlocks(run.flatMap((c) => inline(c, ctx))), ""); run = []; };
    for (const c of el.childNodes) {
      if (isEl(c) && BLOCK.has(tag(c))) { flushRun(); blocks(c, ctx, out); } else run.push(c);
    }
    flushRun();
    return;
  }
  out.push(...segsToBlocks(inline(el, ctx)), "");
}

const JUNK_LINE = /^(\*\*)?(share this|share on|follow us|join (our|us on|the) (whatsapp|telegram|community|group)|click here to join|join our whatsapp|copy code|chatgpt said|you said|read more\.?$|subscribe to our)/i;

function toMarkdown(html: string, ctx: Ctx) {
  const root = nhp.parse(tidy(html), { blockTextElements: { pre: true } });
  const out: string[] = [];
  for (const c of root.childNodes) blocks(c, ctx, out);
  const kept: string[] = [];
  for (const line of out) {
    const t = line.trim();
    const linkOnly = t.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
    if (t && (JUNK_LINE.test(t) || (/chat\.whatsapp\.com|wa\.me\/|t\.me\//.test(t) && linkOnly.length < 200))) { ctx.dropped.push(`line "${clip(linkOnly, 50)}"`); continue; }
    // A short, fully bold line that doesn't end a sentence is really a subheading.
    const bold = /^\*\*([^*]{3,100})\*\*:?$/.exec(t);
    if (bold && !/[.!?]$/.test(bold[1]!.trim())) { kept.push("", `### ${bold[1]!.trim().replace(/:$/, "")}`, ""); continue; }
    kept.push(line.replace(/\s+$/, ""));
  }
  // Blank line between blocks (but keep list items and table rows together); at most one blank line.
  const md: string[] = [];
  for (let k = 0; k < kept.length; k++) {
    const l = kept[k]!;
    if (!l.trim()) { if (md.length && md.at(-1) !== "") md.push(""); continue; }
    const prev = md.at(-1) ?? "";
    const together = (/^(- |\d+\. )/.test(l) && /^(- |\d+\. )/.test(prev)) || (l.startsWith("|") && prev.startsWith("|")) || (l.startsWith(">") && prev.startsWith(">"));
    if (md.length && prev !== "" && !together) md.push("");
    md.push(l);
  }
  // Drop a trailing divider and empty space.
  while (md.length && (md.at(-1) === "" || md.at(-1) === "---")) md.pop();
  while (md.length && (md[0] === "" || md[0] === "---")) md.shift();
  // An opening line with no full stop is the post's own title or a heading: mark it as one.
  if (md[0] && md[0].length < 150 && !/^(#|!\[|\||>|- |\d+\. )/.test(md[0]) && !/[.!?:;,]$/.test(md[0].replace(/\*+$/, ""))) md[0] = `## ${md[0].replace(/\*\*/g, "")}`;
  return md.join("\n");
}

// ── Sorting ──────────────────────────────────────────────────────────────────
const RESEARCH_CATS = ["library-and-information-science", "research-dissemination", "insights-for-researchers", "publishing-peer-review", "ijcric", "book-review", "lecture-note", "phd-defence"];
const GUIDE_CATS = ["scholarship-insights-tips", "academic-resources", "course", "training", "internship", "academic-job-market"];
const STORY_CATS = ["success-stories", "scholar-spotlight", "educator-spotlight", "children-development", "scholar-digest", "editorial", "professional-news", "storytelling", "optimistic-point"];
const HEALTH_CATS = ["health-commnication", "health-infomation"];
const OFF_TOPIC = [...HEALTH_CATS, "children-development"];
const OPP_WORDS = /scholarship|fellowship|internship|postdoctoral|lecturer position|hiring|research scientist|\bmba\b|graduate award/i;
const NOT_OPP = /^(?!20\d\d\b)\d+\s|mistakes|documents|tips|must-have|last call|no ielts|journey|wins|boosts|explore educational|interdisciplinary scholarship/i;
const GUIDE_WORDS = /how to|guide|tips|mistakes|documents|step-by-step|strategies|applying/i;

function classify(title: string, catSlugs: string[]) {
  const reasons: string[] = [];
  const has = (list: string[]) => catSlugs.some((c) => list.includes(c));
  if (OPP_WORDS.test(title) && !NOT_OPP.test(title) && !has(STORY_CATS) && !catSlugs.includes("course")) {
    reasons.push("title names one opportunity");
    return { as: "opportunity" as const, reasons };
  }
  if (has(GUIDE_CATS) && GUIDE_WORDS.test(title)) return { as: "article" as const, category: "guides", reasons: ["application guide"] };
  if (has(RESEARCH_CATS)) return { as: "article" as const, category: "research", reasons: ["research / library science category"] };
  if (has(GUIDE_CATS) || GUIDE_WORDS.test(title)) return { as: "article" as const, category: "guides", reasons: ["learning category"] };
  return { as: "article" as const, category: "knowledge", reasons: ["news, stories and explainers"] };
}

// ── Opportunity details (best effort; flagged for review) ───────────────────
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MON = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const iso = (y: string, m: string, d: string) => {
  const mi = /^\d+$/.test(m) ? Number(m) : MONTHS.findIndex((x) => x.startsWith(m.toLowerCase().slice(0, 3))) + 1;
  const dd = Number(d);
  if (!mi || dd < 1 || dd > 31) return null;
  return `${y}-${String(mi).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
};
function findDate(s: string): string | null {
  let m = new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON}\\.?,?\\s+(20\\d\\d)`, "i").exec(s);
  if (m) return iso(m[3]!, m[2]!, m[1]!);
  m = new RegExp(`${MON}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)`, "i").exec(s);
  if (m) return iso(m[3]!, m[1]!, m[2]!);
  m = /(20\d\d)-(\d{2})-(\d{2})/.exec(s);
  return m ? iso(m[1]!, m[2]!, m[3]!) : null;
}
const COUNTRIES: [RegExp, string][] = [
  [/\b(uk|united kingdom|england|scotland|wales|london|oxford|manchester|birmingham|warwick|bradford|goldsmiths)\b/i, "United Kingdom"],
  [/\b(usa|u\.s\.|united states|america|stanford|illinois|kentucky|michigan|florida|miami|orlando)\b/i, "United States"],
  [/\b(canada|canadian|alberta|calgary|winnipeg|trent)\b/i, "Canada"], [/\b(australia|australian|melbourne|queensland|western australia)\b/i, "Australia"],
  [/\b(germany|german|daad|hamburg|gottingen|göttingen|berlin)\b/i, "Germany"], [/\b(netherlands|dutch|groningen|leiden|the hague)\b/i, "Netherlands"],
  [/\b(france|sciences po|paris)\b/i, "France"], [/\b(spain|barcelona|madrid)\b/i, "Spain"], [/\b(switzerland|swiss)\b/i, "Switzerland"],
  [/\b(denmark|danish|aarhus)\b/i, "Denmark"], [/\b(norway|norwegian)\b/i, "Norway"], [/\b(sweden|swedish)\b/i, "Sweden"],
  [/\b(estonia)\b/i, "Estonia"], [/\b(turkey|türkiye|sabanci|bilkent)\b/i, "Turkey"], [/\b(qatar|doha)\b/i, "Qatar"],
  [/\b(saudi|kfupm|king fahd)\b/i, "Saudi Arabia"], [/\b(dubai|uae|united arab emirates)\b/i, "United Arab Emirates"],
  [/\b(china|chinese|jiangsu|yenching|beijing)\b/i, "China"], [/\b(japan|mext)\b/i, "Japan"], [/\b(taiwan|kaohsiung)\b/i, "Taiwan"],
  [/\b(indonesia|uns)\b/i, "Indonesia"], [/\b(russia|skoltech)\b/i, "Russia"], [/\b(mexico)\b/i, "Mexico"],
  [/\b(trinidad)\b/i, "Trinidad and Tobago"], [/\b(nigeria|nigerian|nnpc|ibadan)\b/i, "Nigeria"], [/\b(ghana|knust)\b/i, "Ghana"],
  [/\b(south africa|pretoria)\b/i, "South Africa"], [/\b(kenya)\b/i, "Kenya"], [/\b(belgium)\b/i, "Belgium"], [/\b(italy)\b/i, "Italy"],
];
const country = (s: string) => COUNTRIES.find(([re]) => re.test(s))?.[1] ?? "";
// Tried in order; the first match wins (so "Fully Funded University of X" gives "University of X").
const PROVIDERS: [RegExp, string?][] = [
  [/\bOxford\b/, "University of Oxford"], [/Rhodes/, "Rhodes Trust"], [/\bMEXT\b|Japan Government/, "Government of Japan (MEXT)"],
  [/Chevening/, "UK Government (Chevening)"], [/Goldsmiths/, "Goldsmiths, University of London"], [/Mastercard Foundation|Mastercard Scholarship/, "Mastercard Foundation"],
  [/(University of [A-Z][\w'’-]+(?: [A-Z][\w'’-]+){0,2})/], [/((?:[A-Z][\w'’-]+ ){1,3}University)/],
  [/(Government of [A-Z]\w+(?: and [A-Z]\w+)?)/], [/((?:[A-Z][\w'’-]+ )?[A-Z][\w'’-]+ (?:Foundation|Institute|Academy))/],
  [/(DAAD|Erasmus Mundus|Knight-Hennessy|INTERPOL|Deloitte|Sciences Po|Skoltech|United Nations University|United Nations|Australia Awards|TotalEnergies|KAAD)/],
];
const NOT_PROVIDER = /\s+(Full|DeepMind|Graduate|Scholarships?|Merit|Presidential|President|Masters?|DAAD|Global|Excellence|International|RTP|Chancellor’?s?|Fully|Funded)\b.*$/;
const LEAD_NOISE = /^((?:20\d\d|The|Fully|Funded|Apply|Now|for|the|Pursue|Excellence|with|Exciting|Ultimate|Guide|to|Securing|How|Apply)\s+)+/;
function providerFrom(title: string) {
  for (const [re, fixed] of PROVIDERS) {
    const m = re.exec(title);
    if (m) return fixed ?? m[1]!.replace(LEAD_NOISE, "").replace(NOT_PROVIDER, "").trim();
  }
  return "";
}

function opportunityFields(title: string, md: string, links: { href: string; text: string }[]) {
  const text = `${title}\n${md}`;
  const lower = text.toLowerCase();
  const head = `${title} ${md.slice(0, 1500)}`.toLowerCase();
  const type = /internship/i.test(title) ? "programme" : /lecturer|hiring|position|research scientist|postdoctoral opportunities/i.test(title) ? "job"
    : /fellowship|postdoc/i.test(title) ? "fellowship" : /\bgrant\b/i.test(title) ? "grant" : "scholarship";
  const levels = [["phd", /\bph\.?d|doctoral|doctorate/], ["masters", /\bmaster|\bmsc\b|\bma\b|\bmba\b|postgraduate/], ["undergraduate", /undergraduate|bachelor/], ["postdoc", /postdoc/]] as const;
  const inTitle = levels.filter(([, re]) => re.test(title.toLowerCase()));
  const inHead = levels.filter(([, re]) => re.test(head));
  const level = type === "job" ? "faculty" : (inTitle.length === 1 ? inTitle[0]![0] : inTitle.length === 0 && inHead.length === 1 ? inHead[0]![0] : "any");
  const funding = type === "job" ? "salary" : /fully[- ]funded|full scholarship|full funding|full tuition|fully[- ]sponsored/.test(lower) ? "fully_funded" : /partial|tuition (fee )?waiver|up to \$|discount/.test(lower) ? "partial" : "other";
  const dl = /deadline[^\n]{0,80}/i.exec(md);
  const deadline = dl ? findDate(dl[0]) : null;
  const external = links.filter((l) => /^https?:/.test(l.href) && !SOCIAL.test(new URL(l.href).host) && !l.href.includes(OWN_HOST));
  const official = external.find((l) => /apply|official|portal|website|here|register|link|more information/i.test(l.text)) ?? external[0];
  const provider = providerFrom(title);
  return { type, level, funding, deadline, official_url: official?.href ?? "", provider, country: country(title) || country(md.slice(0, 1500)) };
}

// ── Expiry: only content that is still valid is imported ─────────────────────
const TODAY = new Date().toISOString().slice(0, 10);
const daysAgo = (d: string) => (Date.parse(TODAY) - Date.parse(d.slice(0, 10))) / 86_400_000;
// Posts that announce something with a date (a call, an event, an intake) rather than explain something.
const ANNOUNCEMENT = /call for|calling all|invites?\b|invitation|free webinar|join (the|our|us)|register|announcing|announcement|last call|apply now|now open|opens\b|registration|upcoming|webinar series|conference 20\d\d|liscon|acir|laris|become a .* in \d+ weeks/i;
// The same, said in the opening text ("is set to host", "will take place", "register here").
const ANNOUNCES_IN_TEXT = /\b(will (take place|hold|be held|host|feature|run)|is set to (host|hold|take place)|is hosting|are (cordially )?invited|register (now|here|via|at)|registration (is|link|closes)|to attend this)\b/i;
const allDates = (s: string) => {
  const out: string[] = [];
  const re = new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON}\\.?,?\\s+(20\\d\\d)|${MON}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)`, "gi");
  for (const m of s.matchAll(re)) { const d = m[1] ? iso(m[3]!, m[2]!, m[1]) : iso(m[6]!, m[4]!, m[5]!); if (d) out.push(d); }
  return out.sort();
};
const COLLECTION_PATH: Record<string, string> = { scholarship: "/scholarships", fellowship: "/fellowships", grant: "/research-grants", job: "/academic-jobs", programme: "/programmes" };

// ── Build rows ───────────────────────────────────────────────────────────────
const normTitle = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const ts = (d: string) => d.replace("T", " ").slice(0, 19);
const slugify = (s: string) => decodeURIComponent(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
const oldPath = (link: string) => { try { return new URL(link).pathname.toLowerCase().replace(/\/+$/, "") || "/"; } catch { return ""; } };

type Row = Record<string, unknown> & { kind: "article" | "opportunity"; slug: string; title: string; flags: string[]; old_url: string; old_path: string; dropped: string[] };
const rows: Row[] = [];
const redirects: { from: string; to: string; why: string }[] = [];
const skipped: { slug: string; title: string; why: string; old_url: string }[] = [];
const media = new Set<string>();
const seen = new Map<string, Row>();

// Newest first, so a duplicate keeps its most recent version.
for (const p of [...posts].sort((a, b) => b.modified.localeCompare(a.modified))) {
  const ov: Override = overrides.posts[p.slug] ?? {};
  const title = ov.title ?? decode(p.title.rendered).replace(/\s*\|\s*$/, "");
  const catSlugs = p.categories.map((c) => cats.get(c) ?? "");
  const slug = slugify(p.slug);
  const from = oldPath(p.link);
  const sectionPath = (cat: string) => (cat === "guides" ? "/learning" : `/${cat}`);

  const auto = classify(title, catSlugs);
  const as = ov.as ?? auto.as;
  const category = ov.category ?? ("category" in auto ? auto.category : "knowledge");
  if (ov.skip) {
    skipped.push({ slug, title, why: ov.skip, old_url: p.link });
    redirects.push({ from, to: as === "opportunity" ? "/opportunities" : sectionPath(category), why: `skipped: ${ov.skip}` });
    continue;
  }

  const dup = seen.get(normTitle(title));
  if (dup) {
    redirects.push({ from, to: `/${dup.kind === "article" ? "articles" : "opportunities"}/${dup.slug}`, why: "duplicate of a newer post" });
    dup.flags.push(`merged duplicate: ${p.slug}`);
    continue;
  }

  const ctx: Ctx = { media: new Set<string>(), dropped: [], links: [] };
  let body = toMarkdown(p.content.rendered, ctx);
  // A byline in the text ("By Dr. X | 1 October 2025") names the real author: use it, and drop it from the text.
  let bylineAuthor = "";
  body = body.replace(/^((?:##[^\n]*\n\n)?)\*{0,2}By ([A-Z][^|\n*]{3,60}?)\*{0,2}\s*(?:\||,|–|—)\s*\*{0,2}([^\n]{0,40}?20\d\d)?\*{0,2}\s*(?=\S)/, (m, lead: string, who: string) => { bylineAuthor = who.trim(); return lead; });
  // Summary: the opening paragraphs of the cleaned text (WordPress excerpts run headings into the first sentence).
  const opening = body.split("\n").filter((l) => l.trim() && !/^(#|!\[|\||---|>)/.test(l)).slice(0, 3)
    .map((l) => l.replace(/^(- |\d+\. )/, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*+/g, "")).join(" ").replace(/\s+/g, " ").trim();
  const excerpt = clip(opening, 280) || clip(decode(p.excerpt.rendered).replace(/\s*\[(…|&hellip;|\.\.\.)\]\s*$/, ""), 280);
  const fm = p._embedded?.["wp:featuredmedia"]?.[0];
  const sizes = fm?.media_details?.sizes ?? {};
  const best = sizes.large ?? sizes.medium_large ?? sizes["1536x1536"] ?? sizes.full;
  const image = cleanImage(best?.source_url ?? fm?.source_url) ?? (/^!\[[^\]]*\]\((https:[^)]+)\)/m.exec(body)?.[1] ?? "");
  if (image.includes(`${OWN_HOST}/wp-content/`)) ctx.media.add(image);
  const authorKey = p._embedded?.author?.[0]?.name ?? "";
  const author = bylineAuthor || (overrides.authors[authorKey] ?? "Optimistic Scholar Editors");

  const flags: string[] = [];
  const words = body.split(/\s+/).length;
  if (words < 250) flags.push(`short (${words} words)`);
  if (!image) flags.push("no image");
  if (catSlugs.some((c) => HEALTH_CATS.includes(c))) flags.push("health advice: hidden from search (noindex) until reviewed");
  if (/\+?\d[\d\s()-]{9,}\d/.test(body.replace(/\]\([^)]*\)/g, ""))) flags.push("contains a phone number");
  if (ctx.dropped.length) flags.push(`removed ${ctx.dropped.length}: ${[...new Set(ctx.dropped)].slice(0, 3).join("; ")}`);
  if (slug !== p.slug) { flags.push("address changed"); redirects.push({ from, to: `/${as === "article" ? "articles" : "opportunities"}/${slug}`, why: "slug cleaned" }); }

  const base = {
    slug, title, body, image_url: image, old_url: p.link, old_path: from, dropped: ctx.dropped,
    created_at: ts(p.date), updated_at: ts(p.modified),
    seo_description: clip(excerpt, 155), noindex: ov.noindex ?? catSlugs.some((c) => HEALTH_CATS.includes(c)) ? 1 : 0,
    wp_categories: catSlugs, wp_tags: p.tags.map((t) => tagNames.get(t) ?? "").filter(Boolean),
  };
  let row: Row;
  if (as === "opportunity") {
    const f = { ...opportunityFields(title, body, ctx.links), ...Object.fromEntries(Object.entries(ov).filter(([k]) => ["type", "level", "funding", "provider", "country", "deadline", "official_url"].includes(k))) };
    if (!f.deadline) flags.push("no deadline found");
    else if (f.deadline < new Date().toISOString().slice(0, 10)) flags.push(`closed (deadline ${f.deadline})`);
    if (!f.official_url) flags.push("no official link found");
    if (!f.provider) flags.push("provider unknown");
    row = { kind: "opportunity", ...base, ...f, summary: excerpt, amount: "", flags, reasons: ov.as ? ["override"] : auto.reasons };
  } else {
    row = { kind: "article", ...base, category, excerpt, author, published_on: p.date.slice(0, 10), flags, reasons: ov.as || ov.category ? ["override"] : auto.reasons };
  }
  // Leave out anything that has expired (old links go to the closest live page instead).
  let expired = "";
  if (row.kind === "opportunity") {
    const dl = row.deadline as string | null;
    if (dl && dl < TODAY) expired = `deadline passed (${dl})`;
    else if (!dl && daysAgo(p.date) > 365) expired = `no deadline given, posted ${p.date.slice(0, 10)}`;
  } else if (ANNOUNCEMENT.test(title) || ANNOUNCES_IN_TEXT.test(body.slice(0, 700))) {
    const last = allDates(`${title}\n${body}`).at(-1);
    if (last ? last < TODAY : daysAgo(p.date) > 180) expired = last ? `announcement, last date ${last}` : `announcement, posted ${p.date.slice(0, 10)}`;
  }
  // Leave out what doesn't make sense on a scholarship and research site, or says too little to help anyone.
  if (!expired && catSlugs.some((c) => OFF_TOPIC.includes(c))) expired = "off-topic for Optimistic Scholar";
  if (!expired && words < 200) expired = `too thin to be useful (${words} words)`;
  if (expired && !ov.keep) {
    const to = row.kind === "opportunity" ? COLLECTION_PATH[row.type as string] ?? "/opportunities" : sectionPath(category);
    skipped.push({ slug, title, why: expired, old_url: p.link });
    redirects.push({ from, to, why: expired.split(" (")[0]! });
    // A redirect for a cleaned slug would now point nowhere: send it to the same place.
    for (const r of redirects) if (r.to.endsWith(`/${slug}`)) r.to = to;
    continue;
  }
  for (const m of ctx.media) media.add(m);
  rows.push(row);
  seen.set(normTitle(title), row);
}

// Internal links: old post addresses → their new pages.
const newPath = new Map<string, string>();
for (const r of rows) {
  const to = `/${r.kind === "article" ? "articles" : "opportunities"}/${r.slug}`;
  newPath.set(r.old_path, to);
  newPath.set(`/${r.slug}`, to);
}
for (const r of redirects) newPath.set(r.from, r.to);
for (const r of rows) {
  r.body = (r.body as string).replace(/\]\((\/[^)\s#?]*)([^)]*)\)/g, (m, path: string, rest: string) => {
    const key = path.toLowerCase().replace(/\/+$/, "") || "/";
    const last = `/${key.split("/").filter(Boolean).at(-1) ?? ""}`;
    const to = newPath.get(key) ?? newPath.get(last);
    return to ? `](${to}${rest.startsWith("#") ? rest : ""})` : m;
  });
}

// External images that no longer load are removed (checked once each).
const external = new Set<string>();
for (const r of rows) for (const m of (r.body as string).matchAll(/^!\[[^\]]*\]\((https:[^)]+)\)$/gm)) if (!m[1]!.includes(OWN_HOST)) external.add(m[1]!);
const dead = new Set<string>();
await Promise.all([...external].map(async (u) => {
  try {
    const res = await fetch(u, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok || !(res.headers.get("content-type") || "").startsWith("image/")) dead.add(u);
    await res.body?.cancel();
  } catch { dead.add(u); }
}));
for (const r of rows) {
  const before = r.body as string;
  r.body = before.split("\n").filter((l) => { const m = /^!\[[^\]]*\]\((https:[^)]+)\)$/.exec(l); return !(m && dead.has(m[1]!)); }).join("\n").replace(/\n{3,}/g, "\n\n");
  if (r.body !== before) r.flags.push("removed broken external image");
  if (r.image_url && dead.has(r.image_url as string)) r.image_url = "";
}

writeFileSync(".wp-import/clean.json", JSON.stringify({ site: meta.site, generated: new Date().toISOString(), rows, redirects, skipped, media: [...media].sort() }, null, 1));

// ── Review report ────────────────────────────────────────────────────────────
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const count = (k: string, v?: string) => rows.filter((r) => r.kind === k && (!v || r.category === v)).length;
const tr = (r: Row) => `<tr><td><a href="${esc(r.old_url)}" target="_blank" rel="noopener">${esc(r.title)}</a><div class="s">${esc(r.slug)}</div></td>
<td>${r.kind === "article" ? `Article · ${esc({ guides: "Learning", research: "Research", knowledge: "Knowledge" }[r.category as string])}` : `Opportunity · ${esc(r.type)}<div class="s">${esc([r.provider, r.country, r.level, r.funding].filter(Boolean).join(" · "))}</div><div class="s">deadline ${esc(r.deadline ?? "—")}${r.official_url ? ` · <a href="${esc(r.official_url)}" target="_blank" rel="noopener">official link</a>` : ""}</div>`}</td>
<td>${(r.flags as string[]).map((f) => `<span class="f">${esc(f)}</span>`).join(" ") || "—"}</td></tr>`;
writeFileSync(".wp-import/review.html", `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WordPress import review</title>
<style>body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#1b2333;background:#fff}h1{font-size:22px}table{border-collapse:collapse;width:100%}td,th{border-top:1px solid #e3e6ee;padding:8px;vertical-align:top;text-align:left}th{background:#f4f6fa;position:sticky;top:0}.s{color:#667;font-size:12px}.f{display:inline-block;background:#fff4e0;border:1px solid #f0d39a;border-radius:10px;padding:0 7px;margin:1px;font-size:12px}a{color:#1d3f8f}</style>
<h1>WordPress import review — ${esc(meta.site)}</h1>
<p>${posts.length} posts read. <b>${count("article")}</b> articles (Learning ${count("article", "guides")}, Research ${count("article", "research")}, Knowledge ${count("article", "knowledge")}), <b>${count("opportunity")}</b> opportunities, ${skipped.length} skipped, ${redirects.length} redirects, ${media.size} images to copy, ${dead.size} broken external images removed.</p>
<p class="s">To change where a post goes, add it to scripts/wp-import/overrides.json and run <code>npm run wp:clean</code> again. Comments, user accounts and emails are not imported.</p>
<table><thead><tr><th>Post (links to the old page)</th><th>Goes to</th><th>Check</th></tr></thead><tbody>
${rows.filter((r) => r.kind === "opportunity").map(tr).join("\n")}
${rows.filter((r) => r.kind === "article").map(tr).join("\n")}
</tbody></table>
${skipped.length ? `<h2>Skipped</h2><ul>${skipped.map((s) => `<li>${esc(s.title)} — ${esc(s.why)}</li>`).join("")}</ul>` : ""}
<h2>Redirects added</h2><ul>${redirects.map((r) => `<li><code>${esc(r.from)}</code> → <code>${esc(r.to)}</code> <span class="s">(${esc(r.why)})</span></li>`).join("")}</ul>`);

console.log(`${rows.length} rows (${count("article")} articles, ${count("opportunity")} opportunities), ${skipped.length} skipped, ${redirects.length} redirects, ${media.size} images, ${dead.size} dead external images.`);
console.log("Review: .wp-import/review.html. Next: npm run wp:media, then npm run wp:load");
