"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/auth";
import { NOW_SQL, query, queryOne, run, type SqlValue } from "@/lib/db";
import { allow } from "@/lib/ratelimit";
import { getResource } from "@/lib/resources";
import { slugify } from "@/lib/format";
import { pingIndexNow } from "@/lib/indexnow";

export type SaveState = { error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string | number> } | null;

// ── Login ──────────────────────────────────────────────────────
export async function login(_: { error?: string } | null, fd: FormData) {
  if (!(await allow("login", 5, 15 * 60))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const ok = passwordMatches(String(fd.get("password") ?? ""));
  if (!ok) return { error: "That password is not correct." };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

// ── Create / update ────────────────────────────────────────────
export async function saveItem(table: string, id: number | null, _: SaveState, fd: FormData): Promise<SaveState> {
  await requireAdmin();
  const res = getResource(table);
  if (!res) return { error: "Unknown content type." };

  const values: Record<string, SqlValue> = {};
  const fieldErrors: Record<string, string> = {};

  for (const f of res.fields) {
    const raw = String(fd.get(f.name) ?? "").trim();
    if (f.type === "checkbox") { values[f.name] = fd.get(f.name) ? 1 : 0; continue; }
    if (f.max && raw.length > f.max) fieldErrors[f.name] = `Keep this under ${f.max.toLocaleString()} characters.`;
    if (f.required && !raw && f.name !== "slug") fieldErrors[f.name] = "This field is required.";
    // Image fields may also point at a file on this site (/images/…), so they survive a domain change.
    const sitePath = f.name === "image_url" && /^\/(images|wp-content)\/[\w\-./]+$/.test(raw) && !raw.includes("..");
    if (raw && f.type === "url" && !sitePath && !/^https?:\/\/[^\s]+$/i.test(raw)) fieldErrors[f.name] = "Enter a full link starting with https://";
    if (raw && f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) fieldErrors[f.name] = "Enter a valid date.";
    if (raw && f.type === "datetime" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) fieldErrors[f.name] = "Enter a valid date and time.";
    if (raw && f.type === "select" && f.options && !(raw in f.options)) fieldErrors[f.name] = "Choose an option from the list.";
    values[f.name] = raw === "" && (f.type === "date" || f.type === "datetime") ? null : raw;
  }

  values.slug = slugify(String(values.slug || values.title || ""));
  if (!values.slug) fieldErrors.slug = "Add a title or slug.";
  if (table === "articles" && values.published && !values.published_on) values.published_on = new Date().toISOString().slice(0, 10);
  if (table === "events" && values.ends_at && values.starts_at && String(values.ends_at) < String(values.starts_at)) {
    fieldErrors.ends_at = "The end must be after the start.";
  }

  if (!fieldErrors.slug) {
    const clash = await queryOne<{ id: number }>(`SELECT id FROM ${res.key} WHERE slug = ? AND id != ?`, [values.slug, id ?? -1]);
    if (clash) fieldErrors.slug = "Another item already uses this URL. Change the slug.";
  }
  if (Object.keys(fieldErrors).length) {
    // Send the submitted values back so the form keeps what was typed.
    const submitted: Record<string, string | number> = {};
    for (const f of res.fields) submitted[f.name] = f.type === "checkbox" ? (fd.get(f.name) ? 1 : 0) : String(fd.get(f.name) ?? "");
    return { error: "Please fix the highlighted fields.", fieldErrors, values: submitted };
  }

  // Column names come only from the fixed field list above, never from the form.
  const cols = Object.keys(values);
  const args = cols.map((c) => values[c]!);
  let newId = id;
  if (id) {
    await run(`UPDATE ${res.key} SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = ${NOW_SQL} WHERE id = ?`, [...args, id]);
  } else {
    const r = await run(`INSERT INTO ${res.key} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, args);
    newId = Number(r.lastInsertRowid);
  }
  revalidatePath("/", "layout");
  // Tell Bing & co. straight away when a public page is published or updated.
  if (values.published && res.publicPath && !values.noindex) {
    await pingIndexNow([`${res.publicPath}/${values.slug}`, "/sitemap.xml"]);
  }
  redirect(`/admin/${res.key}/${newId}?saved=1`);
}

export async function deleteItem(table: string, id: number) {
  await requireAdmin();
  const res = getResource(table);
  if (!res) return;
  await run(`DELETE FROM ${res.key} WHERE id = ?`, [id]);
  revalidatePath("/", "layout");
  redirect(`/admin/${res.key}?deleted=1`);
}

// ── Messages & subscribers ─────────────────────────────────────
export async function markMessage(id: number, read: boolean) {
  await requireAdmin();
  await run("UPDATE messages SET is_read = ? WHERE id = ?", [read ? 1 : 0, id]);
  revalidatePath("/admin/messages");
}

export async function deleteMessage(id: number) {
  await requireAdmin();
  await run("DELETE FROM messages WHERE id = ?", [id]);
  revalidatePath("/admin/messages");
}

export async function deleteSubscriber(id: number) {
  await requireAdmin();
  await run("DELETE FROM subscribers WHERE id = ?", [id]);
  revalidatePath("/admin/subscribers");
}

// ── Visitor submissions ────────────────────────────────────────
export async function markSubmission(id: number, status: "new" | "done") {
  await requireAdmin();
  await run("UPDATE submissions SET status = ? WHERE id = ?", [status, id]);
  revalidatePath("/admin", "layout");
}

export async function deleteSubmission(id: number) {
  await requireAdmin();
  await run("DELETE FROM submissions WHERE id = ?", [id]);
  revalidatePath("/admin", "layout");
}

/** Turns a suggestion into an unpublished draft and opens it in the editor. */
export async function draftFromSubmission(id: number) {
  await requireAdmin();
  const s = await queryOne<{ kind: string; title: string; organisation: string; url: string; country: string; deadline: string | null; details: string; name: string }>(
    "SELECT * FROM submissions WHERE id = ?", [id]);
  if (!s) return;
  const base = slugify(s.title) || `draft-${id}`;
  const slug = (await queryOne("SELECT 1 FROM opportunities WHERE slug = ? UNION SELECT 1 FROM articles WHERE slug = ? UNION SELECT 1 FROM events WHERE slug = ?", [base, base, base]))
    ? `${base}-${id}` : base;
  const summary = s.details.replace(/\s+/g, " ").slice(0, 280);
  let table: string;
  let newId: number;
  if (s.kind === "event") {
    table = "events";
    const r = await run(`INSERT INTO events (slug, title, organiser, location, starts_at, summary, body, registration_url, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`, [slug, s.title, s.organisation, s.country, `${s.deadline ?? new Date().toISOString().slice(0, 10)}T09:00`, summary, s.details, s.url]);
    newId = Number(r.lastInsertRowid);
  } else if (s.kind === "article") {
    table = "articles";
    const r = await run(`INSERT INTO articles (slug, title, author, excerpt, body, published) VALUES (?, ?, ?, ?, ?, 0)`,
      [slug, s.title, s.name, summary, s.details]);
    newId = Number(r.lastInsertRowid);
  } else {
    table = "opportunities";
    const r = await run(`INSERT INTO opportunities (slug, title, provider, country, deadline, summary, body, official_url, verified_on, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 0)`, [slug, s.title, s.organisation, s.country, s.deadline, summary, s.details, s.url]);
    newId = Number(r.lastInsertRowid);
  }
  await run("UPDATE submissions SET status = 'done' WHERE id = ?", [id]);
  revalidatePath("/admin", "layout");
  redirect(`/admin/${table}/${newId}`);
}

// ── Reopen alerts ──────────────────────────────────────────────
export type NotifyState = { ok: boolean; message: string } | null;

/**
 * Emails everyone waiting for this opportunity to reopen (via Resend, when
 * RESEND_API_KEY and EMAIL_FROM are set), then deletes their addresses.
 */
export async function notifyReopen(id: number, _: NotifyState): Promise<NotifyState> {
  await requireAdmin();
  const o = await queryOne<{ id: number; title: string; slug: string; deadline: string | null; official_url: string }>(
    "SELECT id, title, slug, deadline, official_url FROM opportunities WHERE id = ?", [id]);
  if (!o) return { ok: false, message: "Opportunity not found." };
  if (!o.deadline || o.deadline < new Date().toISOString().slice(0, 10)) {
    return { ok: false, message: "Set a new future deadline (and save) before notifying people that it has reopened." };
  }
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) return { ok: false, message: "Email sending is not set up (RESEND_API_KEY and EMAIL_FROM). Download the list instead, email people from your own tool, then clear it." };
  const rows = await query<{ email: string }>("SELECT email FROM reopen_alerts WHERE opportunity_id = ?", [id]);
  if (!rows.length) return { ok: false, message: "Nobody is waiting for this opportunity." };

  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const url = `${site}/opportunities/${o.slug}`;
  const deadline = new Date(`${o.deadline}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const text = `Good news: "${o.title}" has reopened.\n\nNew deadline: ${deadline}\nDetails: ${url}\n${o.official_url ? `Apply on the official site: ${o.official_url}\n` : ""}\nYou asked Optimistic Scholar to tell you once when this opportunity reopened. We have now deleted your email address from this alert.\n\nOptimistic Scholar`;
  let sent = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const batch = rows.slice(i, i + 100).map((r) => ({ from, to: [r.email], subject: `Reopened: ${o.title}`, text }));
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(batch),
    });
    if (!res.ok) {
      return { ok: false, message: `Sent ${sent} of ${rows.length}; the email service refused the rest (${res.status}). Nobody else was removed — try again or download the list.` };
    }
    await run(`DELETE FROM reopen_alerts WHERE opportunity_id = ? AND email IN (${batch.map(() => "?").join(", ")})`, [id, ...batch.map((b) => b.to[0]!)]);
    sent += batch.length;
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: `Emailed ${sent} ${sent === 1 ? "person" : "people"}. Their addresses have been deleted.` };
}

/** After emailing people yourself: delete the waiting list for this opportunity. */
export async function clearReopenAlerts(id: number) {
  await requireAdmin();
  await run("DELETE FROM reopen_alerts WHERE opportunity_id = ?", [id]);
  revalidatePath("/admin", "layout");
}

// ── Redirects (SEO) ────────────────────────────────────────────
export type RedirectState = { ok: boolean; message: string } | null;

export async function saveRedirect(_: RedirectState, fd: FormData): Promise<RedirectState> {
  await requireAdmin();
  const { normalisePath } = await import("@/lib/redirects");
  const rawFrom = String(fd.get("from") ?? "").trim();
  const to = String(fd.get("to") ?? "").trim();
  let from = rawFrom;
  try { if (/^https?:\/\//i.test(rawFrom)) from = new URL(rawFrom).pathname; } catch { /* keep as typed */ }
  if (!from.startsWith("/") || from === "/") return { ok: false, message: "“From” must be a path on this site, like /old-page (not the home page)." };
  if (!/^\/[^\s]*$/.test(to) && !/^https:\/\/[^\s]+$/i.test(to)) return { ok: false, message: "“To” must be a path like /scholarships or a full https:// address." };
  const path = normalisePath(from);
  if (path === normalisePath(to)) return { ok: false, message: "A page cannot redirect to itself." };
  await run(`INSERT INTO redirects (from_path, to_path) VALUES (?, ?)
    ON CONFLICT (from_path) DO UPDATE SET to_path = excluded.to_path`, [path, to]);
  await run("DELETE FROM broken_links WHERE path = ? RETURNING path", [path]);
  revalidatePath("/admin/redirects");
  return { ok: true, message: `Saved: ${path} → ${to}` };
}

export async function deleteRedirect(id: number) {
  await requireAdmin();
  await run("DELETE FROM redirects WHERE id = ?", [id]);
  revalidatePath("/admin/redirects");
}

export async function dismissBrokenLink(path: string) {
  await requireAdmin();
  await run("DELETE FROM broken_links WHERE path = ?", [path]);
  revalidatePath("/admin/redirects");
}
