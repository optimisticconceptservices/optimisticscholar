"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { query, queryOne, run } from "@/lib/db";
import { NEWSLETTER_TOPICS } from "@/lib/labels";
import { emailReady, newsletterMail, sendMany } from "@/lib/email";
import { formatDate } from "@/lib/format";

export type NewsletterState = { ok: boolean; message: string } | null;
type Newsletter = { id: number; subject: string; preheader: string; body: string; audience: string; status: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** People a newsletter goes to: everyone, or those who picked the topic (or picked nothing, meaning everything). */
async function audienceEmails(audience: string) {
  if (audience in NEWSLETTER_TOPICS) {
    return query<{ email: string }>(
      "SELECT email FROM subscribers WHERE interests = '' OR (',' || interests || ',') LIKE ? ORDER BY id", [`%,${audience},%`]);
  }
  return query<{ email: string }>("SELECT email FROM subscribers ORDER BY id");
}

export async function countAudience(audience: string) {
  await requireAdmin();
  return (await audienceEmails(audience)).length;
}

/** A first draft from what was published recently: open opportunities and new articles. */
async function draftBody() {
  const today = new Date().toISOString().slice(0, 10);
  const opps = await query<{ slug: string; title: string; deadline: string | null; summary: string }>(
    `SELECT slug, title, deadline, summary FROM opportunities WHERE published = 1 AND (deadline IS NULL OR deadline >= ?)
     ORDER BY created_at DESC LIMIT 6`, [today]);
  const arts = await query<{ slug: string; title: string; category: string; excerpt: string }>(
    "SELECT slug, title, category, excerpt FROM articles WHERE published = 1 ORDER BY published_on DESC NULLS LAST, created_at DESC LIMIT 3");
  const lines = ["Hello,", "", "Here are the newest verified opportunities on Optimistic Scholar. Each one links to its official source.", ""];
  if (opps.length) {
    lines.push("## Open opportunities", "");
    for (const o of opps) {
      lines.push(`**[${o.title}](/opportunities/${o.slug})**${o.deadline ? ` · closes ${formatDate(o.deadline, { day: "numeric", month: "long", year: "numeric" })}` : ""}`, "");
      if (o.summary) lines.push(o.summary, "");
    }
    lines.push("[See all open opportunities, closing soonest first](/opportunities?sort=deadline)", "");
  }
  if (arts.length) {
    lines.push("## New guides and articles", "");
    for (const a of arts) lines.push(`- [${a.title}](/articles/${a.slug})`);
    lines.push("");
  }
  lines.push("Good luck with your applications!", "", "The Optimistic Scholar team");
  return lines.join("\n");
}

export async function createNewsletter() {
  await requireAdmin();
  const month = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const row = await queryOne<{ id: number }>(
    "INSERT INTO newsletters (subject, preheader, body) VALUES (?, ?, ?) RETURNING id",
    [`New scholarships and opportunities: ${month}`, "Verified opportunities closing soon, with links to the official pages.", await draftBody()]);
  redirect(`/admin/newsletter/${row!.id}`);
}

async function saveFields(id: number, fd: FormData) {
  const subject = str(fd, "subject").slice(0, 150);
  const preheader = str(fd, "preheader").slice(0, 200);
  const body = str(fd, "body").slice(0, 50_000);
  const audience = str(fd, "audience");
  if (!subject) return "Please write a subject line.";
  if (body.length < 20) return "Please write the newsletter first.";
  await run(`UPDATE newsletters SET subject = ?, preheader = ?, body = ?, audience = ?,
    updated_at = to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS') WHERE id = ? AND status = 'draft'`,
    [subject, preheader, body, audience in NEWSLETTER_TOPICS ? audience : "all", id]);
  return null;
}

/** One form, three buttons: save, send a test, or send to the audience. */
export async function newsletterAction(id: number, _: NewsletterState, fd: FormData): Promise<NewsletterState> {
  await requireAdmin();
  const current = await queryOne<Newsletter>("SELECT * FROM newsletters WHERE id = ?", [id]);
  if (!current) return { ok: false, message: "Newsletter not found." };
  if (current.status !== "draft") return { ok: false, message: "This newsletter has already been sent." };
  const err = await saveFields(id, fd);
  if (err) return { ok: false, message: err };
  revalidatePath(`/admin/newsletter/${id}`);
  const intent = str(fd, "intent");
  if (intent === "save") return { ok: true, message: "Saved." };

  const n = (await queryOne<Newsletter>("SELECT * FROM newsletters WHERE id = ?", [id]))!;
  if (!emailReady()) return { ok: false, message: "Saved, but email sending is not set up yet (RESEND_API_KEY and EMAIL_FROM in Vercel)." };

  if (intent === "test") {
    const to = str(fd, "test_to").toLowerCase();
    if (!EMAIL.test(to)) return { ok: false, message: "Saved. Enter an email address to send the test to." };
    const r = await sendMany([newsletterMail({ to, subject: `[Test] ${n.subject}`, preheader: n.preheader, markdown: n.body })]);
    return r.error ? { ok: false, message: r.error } : { ok: true, message: `Test sent to ${to}. Check it on your phone and computer before sending to everyone.` };
  }

  if (intent === "send") {
    if (str(fd, "confirm") !== "SEND") return { ok: false, message: "Saved. Type SEND in the box to confirm sending to everyone." };
    // Claim the newsletter first so a double click can never send it twice.
    const claimed = await query<{ id: number }>("UPDATE newsletters SET status = 'sending' WHERE id = ? AND status = 'draft' RETURNING id", [id]);
    if (!claimed.length) return { ok: false, message: "This newsletter is already being sent." };
    const people = await audienceEmails(n.audience);
    const r = await sendMany(people.map((p) => newsletterMail({ to: p.email, subject: n.subject, preheader: n.preheader, markdown: n.body })));
    await run(`UPDATE newsletters SET status = ?, sent_count = ?, sent_at = to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS') WHERE id = ?`,
      [r.sent > 0 ? "sent" : "draft", r.sent, id]);
    revalidatePath("/admin/newsletter");
    revalidatePath(`/admin/newsletter/${id}`);
    if (r.error) return { ok: false, message: `Sent to ${r.sent} of ${people.length}. ${r.error}` };
    return { ok: true, message: `Sent to ${r.sent} ${r.sent === 1 ? "subscriber" : "subscribers"}.` };
  }
  return { ok: true, message: "Saved." };
}

export async function deleteNewsletter(id: number) {
  await requireAdmin();
  await run("DELETE FROM newsletters WHERE id = ? AND status = 'draft'", [id]);
  revalidatePath("/admin/newsletter");
  redirect("/admin/newsletter");
}
