"use server";

import { after } from "next/server";
import { query, queryOne, run } from "@/lib/db";
import { emailReady, emailLayout, markdownToEmailHtml, markdownToText, sendMany, unsubscribeHeaders, unsubscribeUrl, verifyUnsubscribe } from "@/lib/email";
import { allow } from "@/lib/ratelimit";
import { CONTACT_TOPICS, NEWSLETTER_TOPICS, SUBMISSION_KINDS } from "@/lib/labels";
import { slugify } from "@/lib/format";
import { CONSENT_VERSION, REOPEN_CONSENT_VERSION, SIGNUP_SOURCES } from "@/lib/community";

export type FormState = { ok: boolean; message: string; values?: Record<string, string> } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function subscribe(_: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, "website")) return { ok: true, message: "Thanks — you're subscribed." }; // honeypot
  if (!(await allow("newsletter", 5, 3600))) return { ok: false, message: "Too many attempts. Please try again later." };
  const email = str(fd, "email").toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, message: "Please enter a valid email address." };
  const name = str(fd, "name").slice(0, 80);
  const interests = fd.getAll("interests").map(String).filter((t) => t in NEWSLETTER_TOPICS).join(",");
  const rawSource = str(fd, "source");
  const source = (SIGNUP_SOURCES as readonly string[]).includes(rawSource) ? rawSource : "other";
  // Consent record: the form it came from, the wording version shown, and the time (UTC).
  const fresh = await query<{ fresh: boolean }>(`INSERT INTO subscribers (email, name, interests, source, consent_version, consent_at)
    VALUES (?, ?, ?, ?, ?, to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'))
    ON CONFLICT(email) DO UPDATE SET name = CASE WHEN excluded.name != '' THEN excluded.name ELSE subscribers.name END,
      interests = CASE WHEN excluded.interests != '' THEN excluded.interests ELSE subscribers.interests END,
      consent_version = excluded.consent_version, consent_at = excluded.consent_at
    RETURNING (xmax = 0) AS fresh`,
    [email, name, interests, source, CONSENT_VERSION]);
  // A welcome email for new subscribers only, sent after the reply so the form stays fast.
  if (fresh[0]?.fresh && emailReady()) after(() => sendWelcome(email, name).catch(() => {}));
  // Same answer whether or not the address was already on the list.
  return { ok: true, message: "Thanks — you're subscribed." };
}

export async function sendMessage(_: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, "website")) return { ok: true, message: "Thanks — your message has been sent." };
  if (!(await allow("contact", 5, 3600))) return { ok: false, message: "Too many messages. Please try again later." };
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const topic = str(fd, "topic");
  const message = str(fd, "message");
  const fail = (msg: string): FormState => ({ ok: false, message: msg, values: { name, email, topic, message } });
  if (!name || name.length > 120) return fail("Please enter your name.");
  if (!EMAIL.test(email) || email.length > 254) return fail("Please enter a valid email address.");
  if (message.length < 10) return fail("Please write a little more (at least 10 characters).");
  if (message.length > 5000) return fail("Please keep your message under 5,000 characters.");
  await run("INSERT INTO messages (name, email, topic, message) VALUES (?, ?, ?, ?)",
    [name, email, topic in CONTACT_TOPICS ? topic : "general", message]);
  return { ok: true, message: "Thanks — your message has been sent. We usually reply within two working days." };
}

export async function unsubscribe(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await allow("unsubscribe", 10, 3600))) return { ok: false, message: "Too many attempts. Please try again later." };
  const email = str(fd, "email").toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, message: "Please enter a valid email address." };
  await run("DELETE FROM subscribers WHERE email = ?", [email]);
  // Same answer either way, so nobody can check who is subscribed.
  return { ok: true, message: "Done — that address will not receive any more emails from us." };
}

const HTTP = /^https?:\/\/[^\s]+$/i;

/** "Share your story": saved hidden until an admin publishes it. */
export async function submitTestimonial(_: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, "website")) return { ok: true, message: "Thank you for sharing your story!" };
  if (!(await allow("testimonial", 3, 3600))) return { ok: false, message: "Too many submissions. Please try again later." };
  const name = str(fd, "name"), role = str(fd, "role"), email = str(fd, "email").toLowerCase(), quote = str(fd, "quote");
  const achievement = str(fd, "achievement");
  const fail = (message: string): FormState => ({ ok: false, message, values: { name, role, email, quote, achievement } });
  if (!name || name.length > 120) return fail("Please enter your name.");
  if (role.length > 120) return fail("Please shorten your role and country.");
  if (achievement.length > 120) return fail("Please keep what you achieved under 120 characters.");
  if (!EMAIL.test(email) || email.length > 254) return fail("Please enter a valid email address (we won't publish it).");
  if (quote.length < 30) return fail("Please tell us a little more (at least 30 characters).");
  if (quote.length > 400) return fail("Please keep your story under 400 characters.");
  if (!fd.get("consent")) return fail("Please tick the box to let us publish your story.");
  const slug = `${slugify(name) || "story"}-${Date.now().toString(36)}`;
  await run("INSERT INTO testimonials (slug, title, role, achievement, quote, email, submitted, published, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, 0, 100)",
    [slug, name, role, achievement, quote, email]);
  return { ok: true, message: "Thank you for sharing your story! We read every one and will email you if we publish it." };
}

/** "Suggest something for the site": goes to the admin's Submissions inbox. */
export async function submitSuggestion(_: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, "website")) return { ok: true, message: "Thanks — we've received your suggestion." };
  if (!(await allow("suggest", 5, 3600))) return { ok: false, message: "Too many submissions. Please try again later." };
  const v = {
    kind: str(fd, "kind"), title: str(fd, "title"), organisation: str(fd, "organisation"), url: str(fd, "url"),
    country: str(fd, "country"), deadline: str(fd, "deadline"), details: str(fd, "details"), name: str(fd, "name"), email: str(fd, "email").toLowerCase(),
  };
  const fail = (message: string): FormState => ({ ok: false, message, values: v });
  if (!(v.kind in SUBMISSION_KINDS)) return fail("Please choose what you are suggesting.");
  if (!v.title || v.title.length > 200) return fail("Please add a title (under 200 characters).");
  if (v.url && (!HTTP.test(v.url) || v.url.length > 500)) return fail("Please enter a full link starting with https://");
  if ((v.kind === "opportunity" || v.kind === "event") && !v.url) return fail("Please add the official link so we can verify it.");
  if (v.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(v.deadline)) return fail("Please enter a valid date.");
  if (v.organisation.length > 200 || v.country.length > 200) return fail("Please shorten the organisation or country.");
  if (v.details.length < 20) return fail("Please add a few details (at least 20 characters).");
  if (v.details.length > 5000) return fail("Please keep the details under 5,000 characters.");
  if (!v.name || v.name.length > 120) return fail("Please enter your name.");
  if (!EMAIL.test(v.email) || v.email.length > 254) return fail("Please enter a valid email address.");
  await run(`INSERT INTO submissions (kind, title, organisation, url, country, deadline, details, name, email)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [v.kind, v.title, v.organisation, v.url, v.country, v.deadline || null, v.details, v.name, v.email]);
  return { ok: true, message: "Thanks — we've received your suggestion. We verify everything against official sources before it goes live, usually within a week." };
}


/** "Email me when it reopens" for a closed opportunity. One email when it reopens, then the address is deleted. */
export async function subscribeReopen(opportunityId: number, _: FormState, fd: FormData): Promise<FormState> {
  const done: FormState = { ok: true, message: "Done — we'll email you once when this opportunity reopens." };
  if (str(fd, "website")) return done; // honeypot
  if (!(await allow("reopen", 10, 3600))) return { ok: false, message: "Too many attempts. Please try again later." };
  const email = str(fd, "email").toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, message: "Please enter a valid email address." };
  const opp = await queryOne<{ id: number }>("SELECT id FROM opportunities WHERE id = ? AND published = 1", [opportunityId]);
  if (!opp) return { ok: false, message: "This opportunity is no longer listed." };
  await run(`INSERT INTO reopen_alerts (opportunity_id, email, consent_version) VALUES (?, ?, ?)
    ON CONFLICT (opportunity_id, email) DO NOTHING`, [opportunityId, email, REOPEN_CONSENT_VERSION]);
  // Optional, separate consent: also join the newsletter.
  if (fd.get("newsletter")) {
    await run(`INSERT INTO subscribers (email, source, consent_version, consent_at)
      VALUES (?, 'reopen', ?, to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'))
      ON CONFLICT(email) DO NOTHING`, [email, CONSENT_VERSION]);
  }
  return done;
}

async function sendWelcome(email: string, name: string) {
  const md = `## Welcome${name ? `, ${name.split(" ")[0]}` : ""}!

Thank you for joining the Optimistic Scholar newsletter. You will get a short email when new verified scholarships, grants, fellowships and guides are published, so you never miss a deadline.

**Start here:**

- [Open opportunities, closing soonest first](/opportunities?sort=deadline)
- [Fully funded scholarships](/scholarships/fully-funded)
- [Step-by-step application guides](/learning)

Every listing links to its official source and shows when we last checked it. Good luck with your applications!

The Optimistic Scholar team`;
  const reason = "You are receiving this because you joined the Optimistic Scholar newsletter.";
  await sendMany([{
    to: email, subject: "Welcome to Optimistic Scholar",
    html: emailLayout({ body: markdownToEmailHtml(md), preheader: "Verified scholarships and guides, straight to your inbox.", email, reason }),
    text: `${markdownToText(md)}\n\n---\n${reason}\nUnsubscribe: ${unsubscribeUrl(email)}`,
    headers: unsubscribeHeaders(email),
  }]);
}

/** Unsubscribe from a signed link (the page's button). */
export async function unsubscribeAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = verifyUnsubscribe(str(fd, "e"), str(fd, "t"));
  if (!email) return { ok: false, message: "This unsubscribe link is not valid. Please use the link in your latest email, or contact us." };
  await run("DELETE FROM subscribers WHERE email = ?", [email]);
  return { ok: true, message: "You have been unsubscribed and your email address has been deleted from our list." };
}
