"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { InValue } from "@libsql/client";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/auth";
import { queryOne, run } from "@/lib/db";
import { allow } from "@/lib/ratelimit";
import { getResource } from "@/lib/resources";
import { slugify } from "@/lib/format";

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

  const values: Record<string, InValue> = {};
  const fieldErrors: Record<string, string> = {};

  for (const f of res.fields) {
    const raw = String(fd.get(f.name) ?? "").trim();
    if (f.type === "checkbox") { values[f.name] = fd.get(f.name) ? 1 : 0; continue; }
    if (f.max && raw.length > f.max) fieldErrors[f.name] = `Keep this under ${f.max.toLocaleString()} characters.`;
    if (f.required && !raw && f.name !== "slug") fieldErrors[f.name] = "This field is required.";
    if (raw && f.type === "url" && !/^https?:\/\/[^\s]+$/i.test(raw)) fieldErrors[f.name] = "Enter a full link starting with https://";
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
    await run(`UPDATE ${res.key} SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = datetime('now') WHERE id = ?`, [...args, id]);
  } else {
    const r = await run(`INSERT INTO ${res.key} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, args);
    newId = Number(r.lastInsertRowid);
  }
  revalidatePath("/", "layout");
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
