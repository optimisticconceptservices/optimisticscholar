/** Date and status helpers (no time-zone surprises: dates are stored as YYYY-MM-DD). */

const DAY = 86_400_000;

function parseDate(d: string) {
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return Date.UTC(y!, (m ?? 1) - 1, day ?? 1);
}

export function formatDate(d: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!d) return "";
  return new Date(parseDate(d)).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

/** "2026-12-09T14:00" → "9 Dec 2026, 14:00" (shown as entered, no conversion). */
export function formatDateTime(d: string | null | undefined) {
  if (!d) return "";
  const time = d.length > 10 ? d.slice(11, 16) : "";
  return formatDate(d) + (time && time !== "00:00" ? `, ${time}` : "");
}

export function daysUntil(d: string) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((parseDate(d) - todayUtc) / DAY);
}

export type DeadlineStatus = "open" | "closing" | "closed" | "rolling";

export function deadlineStatus(deadline: string | null): DeadlineStatus {
  if (!deadline) return "rolling";
  const n = daysUntil(deadline);
  if (n < 0) return "closed";
  if (n <= 14) return "closing";
  return "open";
}

export function deadlineText(deadline: string | null) {
  if (!deadline) return "Rolling / no fixed deadline";
  const n = daysUntil(deadline);
  const date = formatDate(deadline);
  if (n < 0) return `Closed ${date}`;
  if (n === 0) return `${date} (today)`;
  if (n === 1) return `${date} (tomorrow)`;
  return `${date} (${n} days left)`;
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "Optimistic Scholar";

/** Rough reading time at ~220 words a minute. */
export function readingMinutes(text: string) {
  return Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));
}

/**
 * Rough date the next round of a closed, usually-yearly opportunity opens:
 * about 8 months after the last deadline (most open 3–5 months before the next
 * deadline), rolled forward by a year at a time until it is in the future. Always shown as an estimate.
 */
export function nextRoundEstimate(deadline: string) {
  const d = new Date(`${deadline.slice(0, 10)}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + 8);
  const now = Date.now();
  while (d.getTime() < now) d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}
