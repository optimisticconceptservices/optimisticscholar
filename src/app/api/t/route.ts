import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/auth";
import { run } from "@/lib/db";
import { allow, clientIp } from "@/lib/ratelimit";

/**
 * Privacy-friendly usage analytics: no cookies, no stored IP addresses.
 * "visitor" is a one-way hash of (secret, day, IP, browser) that changes every day,
 * so a person cannot be recognised across days or identified. Bots, admins, and
 * visitors sending Do Not Track / Global Privacy Control are not counted.
 */
const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora link|whatsapp|telegrambot|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http/i;
const EVENTS = new Set(["read", "apply", "share", "calendar", "reminder", "popup_shown", "popup_joined", "popup_dismissed", "partner", "story_prompt", "graphic", "community", "guide"]);
const KINDS = new Set(["home", "opportunity", "article", "event", "listing", "page"]);

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export async function POST(req: Request) {
  const h = await headers();
  const ua = h.get("user-agent") || "";
  const ok = new Response(null, { status: 204 });
  if (!ua || BOT.test(ua) || h.get("dnt") === "1" || h.get("sec-gpc") === "1") return ok;
  if (h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch")) return ok;
  if (!(await allow("t", 240, 60))) return ok;
  if (await isAdmin()) return ok; // don't count the site's own editors

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return new Response(null, { status: 400 }); }

  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256")
    .update(`${process.env.SESSION_SECRET ?? ""}|${day}|${await clientIp()}|${ua}`).digest("base64url").slice(0, 16);
  const kind = KINDS.has(String(body.kind)) ? String(body.kind) : "page";
  const slug = clip(body.slug, 120);

  if (body.t === "view") {
    const path = clip(body.path, 300).split("?")[0] || "/";
    if (path.startsWith("/admin")) return ok;
    let referrer = "";
    try {
      const r = new URL(clip(body.ref, 500));
      const own = new URL(req.url).host;
      if (r.host && r.host !== own) referrer = r.host.replace(/^www\./, "");
    } catch { /* no or invalid referrer */ }
    const device = /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop";
    const country = (h.get("x-vercel-ip-country") || "").slice(0, 2).toUpperCase();
    const q = clip(body.q, 100).trim().toLowerCase();
    const results = Number.isInteger(body.results) ? Number(body.results) : null;
    await run(`INSERT INTO page_views (day, path, kind, slug, query, results, referrer, country, device, visitor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [day, path, kind, slug, q, results, referrer, country, device, visitor]);
  } else if (body.t === "event" && EVENTS.has(String(body.name))) {
    await run(`INSERT INTO site_events (day, name, kind, slug, value, visitor) VALUES (?, ?, ?, ?, ?, ?)`,
      [day, String(body.name), kind, slug, clip(body.value, 60), visitor]);
  }
  return ok;
}
