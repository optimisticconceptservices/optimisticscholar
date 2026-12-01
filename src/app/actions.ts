"use server";

import { run } from "@/lib/db";
import { allow } from "@/lib/ratelimit";
import { CONTACT_TOPICS, NEWSLETTER_TOPICS, SUBMISSION_KINDS } from "@/lib/labels";
import { slugify } from "@/lib/format";
import { CONSENT_VERSION, SIGNUP_SOURCES } from "@/lib/community";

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
  await run(`INSERT INTO subscribers (email, name, interests, source, consent_version, consent_at)
    VALUES (?, ?, ?, ?, ?, to_char(timezone('UTC', now()), 'YYYY-MM-DD HH24:MI:SS'))
    ON CONFLICT(email) DO UPDATE SET name = CASE WHEN excluded.name != '' THEN excluded.name ELSE subscribers.name END,
      interests = CASE WHEN excluded.interests != '' THEN excluded.interests ELSE subscribers.interests END,
      consent_version = excluded.consent_version, consent_at = excluded.consent_at`,
    [email, name, interests, source, CONSENT_VERSION]);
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
  const fail = (message: string): FormState => ({ ok: false, message, values: { name, role, email, quote } });
  if (!name || name.length > 120) return fail("Please enter your name.");
  if (role.length > 120) return fail("Please shorten your role and country.");
  if (!EMAIL.test(email) || email.length > 254) return fail("Please enter a valid email address (we won't publish it).");
  if (quote.length < 30) return fail("Please tell us a little more (at least 30 characters).");
  if (quote.length > 400) return fail("Please keep your story under 400 characters.");
  if (!fd.get("consent")) return fail("Please tick the box to let us publish your story.");
  const slug = `${slugify(name) || "story"}-${Date.now().toString(36)}`;
  await run("INSERT INTO testimonials (slug, title, role, quote, email, submitted, published, sort_order) VALUES (?, ?, ?, ?, ?, 1, 0, 100)",
    [slug, name, role, quote, email]);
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
