"use client";

import type { Resource } from "@/lib/resources";
import { slugify } from "@/lib/format";

type Values = Record<string, string | number | null>;
type Check = { ok: boolean | "warn"; text: string };

const s = (v: unknown) => (v == null ? "" : String(v));

/** Live Google preview and an SEO checklist that updates as you type. */
export function SeoPanel({ res, live, siteUrl }: { res: Resource; live: Values; siteUrl: string }) {
  const summaryField = res.key === "articles" ? "excerpt" : "summary";
  const title = s(live.seo_title).trim() || s(live.title).trim();
  const desc = s(live.seo_description).trim() || s(live[summaryField]).trim();
  const slug = s(live.slug).trim() || slugify(s(live.title));
  const body = s(live.body);
  const kw = s(live.focus_keyword).trim().toLowerCase();
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const headings = (body.match(/^#{2,3}\s+.+$/gm) ?? []);
  const firstPara = body.split(/\n\s*\n/).find((p) => p.trim() && !/^#|^!\[/.test(p.trim())) ?? "";
  const links = body.match(/\]\((https?:\/\/|\/)[^)]+\)/g) ?? [];
  const internal = links.filter((l) => l.startsWith("](/"));
  const images = body.match(/^!\[([^\]]*)\]/gm) ?? [];
  const minWords = res.key === "articles" ? 600 : 250;
  const has = (t: string) => kw && t.toLowerCase().includes(kw);

  const checks: Check[] = [
    { ok: title.length >= 30 && title.length <= 60 ? true : title.length ? "warn" : false, text: `SEO title is ${title.length} characters (aim for 30–60)` },
    { ok: desc.length >= 70 && desc.length <= 160 ? true : desc.length ? "warn" : false, text: `Description is ${desc.length} characters (aim for 70–160)` },
    { ok: words >= minWords ? true : words >= minWords / 2 ? "warn" : false, text: `${words.toLocaleString()} words (aim for ${minWords}+ for helpful, original content)` },
    { ok: headings.length >= 2 ? true : headings.length ? "warn" : false, text: `${headings.length} section heading${headings.length === 1 ? "" : "s"} (use ## to break up the text)` },
  ];
  if (kw) {
    checks.push(
      { ok: Boolean(has(title)), text: "Focus keyword in the SEO title" },
      { ok: Boolean(has(desc)), text: "Focus keyword in the description" },
      { ok: Boolean(has(firstPara)), text: "Focus keyword in the first paragraph" },
      { ok: headings.some((h) => has(h)) ? true : "warn", text: "Focus keyword in a heading" },
      { ok: slug.includes(slugify(kw)) ? true : "warn", text: "Focus keyword in the URL" },
    );
  } else {
    checks.push({ ok: "warn", text: "Add a focus keyword to get keyword tips" });
  }
  if (res.key === "articles") {
    checks.push(
      { ok: internal.length > 0 ? true : "warn", text: `${internal.length} link${internal.length === 1 ? "" : "s"} to other pages on this site` },
      { ok: links.length - internal.length > 0 ? true : "warn", text: "Links to an authoritative outside source" },
      { ok: images.length === 0 || images.every((i) => i.length > 5) ? true : false, text: images.length ? "Every image has a description (alt text)" : "No images (optional)" },
    );
  }
  if (Number(live.noindex)) checks.unshift({ ok: false, text: "Hidden from Google (noindex is on)" });

  const score = Math.round((checks.reduce((n, c) => n + (c.ok === true ? 1 : c.ok === "warn" ? 0.5 : 0), 0) / checks.length) * 100);
  const grade = score >= 80 ? ["Good", "bg-ok"] : score >= 55 ? ["Needs work", "bg-warn"] : ["Poor", "bg-bad"];
  const host = siteUrl.replace(/^https?:\/\//, "");
  const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-navy">SEO check</p>
        <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${grade[1]}`}>{grade[0]} · {score}</span>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-white p-4 font-[arial,sans-serif] text-[#202124]">
        <p className="text-[11px] uppercase tracking-wide text-[#5f6368]">Google preview</p>
        <p className="mt-2 truncate text-xs text-[#4d5156]">{host} › {res.publicPath.replace("/", "")} › {slug || "…"}</p>
        <p className="mt-0.5 text-lg leading-snug text-[#1a0dab]">{cut(title || "Your title appears here", 60)}{s(live.seo_title).trim() ? "" : " | Optimistic Scholar"}</p>
        <p className="mt-1 text-[13px] leading-snug text-[#4d5156]">{cut(desc || "Your description appears here.", 160)}</p>
      </div>

      <ul className="mt-4 space-y-2 text-sm">
        {checks.map((c) => (
          <li key={c.text} className="flex gap-2">
            <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${c.ok === true ? "bg-ok" : c.ok === "warn" ? "bg-warn" : "bg-bad"}`} />
            <span className="text-ink-2"><span className="sr-only">{c.ok === true ? "Done: " : c.ok === "warn" ? "Could improve: " : "Missing: "}</span>{c.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
