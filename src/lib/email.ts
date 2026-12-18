import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { SITE_NAME, SITE_URL } from "./format";

/**
 * Email through Resend (https://resend.com), set up with two environment variables:
 *   RESEND_API_KEY  the API key
 *   EMAIL_FROM      the sender, e.g. "Optimistic Scholar <news@optimisticscholar.com>" (a domain verified in Resend)
 * Optional: EMAIL_REPLY_TO (where replies go).
 *
 * Every newsletter carries a personal unsubscribe link and the one-click unsubscribe headers
 * (RFC 8058) that Gmail and Yahoo require from bulk senders.
 */
export const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

/** Sends up to 100 emails per request. Returns how many were accepted, and the error if it stopped early. */
export async function sendMany(mails: Mail[]): Promise<{ sent: number; error?: string }> {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: 0, error: "Email sending is not set up (RESEND_API_KEY and EMAIL_FROM)." };
  const replyTo = process.env.EMAIL_REPLY_TO;
  let sent = 0;
  for (let i = 0; i < mails.length; i += 100) {
    const batch = mails.slice(i, i + 100).map((m) => ({ from, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers: m.headers, ...(replyTo ? { reply_to: replyTo } : {}) }));
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(batch),
      signal: AbortSignal.timeout(30_000),
    }).catch((e: Error) => ({ ok: false, status: 0, text: async () => e.message }) as const);
    if (!res.ok) return { sent, error: `The email service refused a batch (${res.status}): ${(await res.text()).slice(0, 200)}` };
    sent += batch.length;
    if (i + 100 < mails.length) await new Promise((r) => setTimeout(r, 600)); // stay under the provider's rate limit
  }
  return { sent };
}

// ── Unsubscribe links: signed, so nobody can unsubscribe someone else ───────
const secret = () => process.env.SESSION_SECRET || "";
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
const sign = (email: string) => createHmac("sha256", secret()).update(`unsubscribe:${email.toLowerCase()}`).digest("base64url").slice(0, 32);

export function unsubscribeUrl(email: string) {
  return `${SITE_URL}/unsubscribe?e=${b64(email.toLowerCase())}&t=${sign(email)}`;
}

/** Returns the email address if the link is genuine, otherwise null. */
export function verifyUnsubscribe(e: string | null | undefined, t: string | null | undefined): string | null {
  if (!e || !t || !secret()) return null;
  let email: string;
  try { email = Buffer.from(e, "base64url").toString("utf8"); } catch { return null; }
  const want = Buffer.from(sign(email)), got = Buffer.from(t);
  return want.length === got.length && timingSafeEqual(want, got) ? email : null;
}

/** Inbox "Unsubscribe" buttons POST to this address (one click, no page). */
const oneClickUrl = (email: string) => `${SITE_URL}/api/unsubscribe?e=${b64(email.toLowerCase())}&t=${sign(email)}`;

export const unsubscribeHeaders = (email: string) => ({
  "List-Unsubscribe": `<${oneClickUrl(email)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

// ── Markdown → email HTML (the same small Markdown the site uses; everything is escaped) ──
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const NAVY = "#14244b", RED = "#c8202f", INK = "#1b2333", MUTED = "#5b6478";

function inline(text: string) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g, (_, t: string, u: string) =>
      `<a href="${u.startsWith("/") ? SITE_URL + u : u}" style="color:${NAVY};font-weight:600;text-decoration:underline">${t}</a>`);
}

export function markdownToEmailHtml(md: string) {
  const out: string[] = [];
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!.trim();
    if (!l) continue;
    let m: RegExpExecArray | null;
    if ((m = /^(#{2,4})\s+(.*)$/.exec(l))) {
      const size = m[1]!.length === 2 ? 22 : 18;
      out.push(`<h${m[1]!.length} style="margin:28px 0 8px;font-family:Georgia,serif;font-size:${size}px;line-height:1.3;color:${NAVY}">${inline(m[2]!)}</h${m[1]!.length}>`);
    } else if ((m = /^!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)$/.exec(l))) {
      out.push(`<img src="${esc(m[2]!)}" alt="${esc(m[1]!)}" width="560" style="display:block;width:100%;max-width:560px;height:auto;border-radius:10px;margin:16px 0" />`);
    } else if (/^-{3,}$/.test(l)) {
      out.push(`<hr style="border:0;border-top:1px solid #e3e6ee;margin:24px 0" />`);
    } else if (/^[-*]\s+/.test(l)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]!)) items.push(lines[i++]!.trim().replace(/^[-*]\s+/, ""));
      i--;
      out.push(`<ul style="margin:12px 0;padding-left:20px">${items.map((t) => `<li style="margin:6px 0">${inline(t)}</li>`).join("")}</ul>`);
    } else if (l.startsWith(">")) {
      out.push(`<p style="margin:16px 0;padding:12px 16px;border-left:3px solid ${RED};background:#f6f7fb">${inline(l.replace(/^>\s?/, ""))}</p>`);
    } else {
      const para = [l];
      while (i + 1 < lines.length && lines[i + 1]!.trim() && !/^(#{2,4}\s|[-*]\s|>|!\[|-{3,})/.test(lines[i + 1]!.trim())) para.push(lines[++i]!.trim());
      out.push(`<p style="margin:14px 0">${inline(para.join(" "))}</p>`);
    }
  }
  return out.join("\n");
}

export function markdownToText(md: string) {
  return md.replace(/\r\n/g, "\n").replace(/^#{2,4}\s+/gm, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t: string, u: string) => `${t} (${u.startsWith("/") ? SITE_URL + u : u})`).trim();
}

/** Wraps content in the branded email layout with the unsubscribe footer. */
export function emailLayout({ body, preheader = "", email, reason }: { body: string; preheader?: string; email: string; reason: string }) {
  const unsub = unsubscribeUrl(email);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(SITE_NAME)}</title></head>
<body style="margin:0;padding:0;background:#f2f4f8">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f8"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${NAVY};padding:20px 28px"><a href="${SITE_URL}" style="color:#ffffff;text-decoration:none;font-family:Georgia,serif;font-size:22px">Optimistic <span style="color:#ff6b77">Scholar</span></a></td></tr>
<tr><td style="padding:8px 28px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:${INK}">${body}</td></tr>
<tr><td style="padding:20px 28px;border-top:1px solid #e3e6ee;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:${MUTED}">
${esc(reason)}<br><a href="${unsub}" style="color:${MUTED}">Unsubscribe</a> · <a href="${SITE_URL}/privacy" style="color:${MUTED}">Privacy</a> · <a href="${SITE_URL}" style="color:${MUTED}">optimisticscholar.com</a><br>
${esc(SITE_NAME)}, a brand of Optimistic Concept Services.
</td></tr></table></td></tr></table></body></html>`;
}

export function newsletterMail({ to, subject, preheader, markdown }: { to: string; subject: string; preheader: string; markdown: string }): Mail {
  const reason = "You are receiving this because you joined the Optimistic Scholar newsletter.";
  return {
    to, subject,
    html: emailLayout({ body: markdownToEmailHtml(markdown), preheader, email: to, reason }),
    text: `${markdownToText(markdown)}\n\n---\n${reason}\nUnsubscribe: ${unsubscribeUrl(to)}`,
    headers: unsubscribeHeaders(to),
  };
}
