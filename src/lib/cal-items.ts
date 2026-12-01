import type { EventItem, Opportunity } from "./data";
import type { CalItem } from "./calendar";
import { nextRoundEstimate, SITE_URL } from "./format";

const host = new URL(SITE_URL).host;

export const eventCalItem = (e: EventItem): CalItem => ({
  uid: `event-${e.id}@${host}`, title: e.title, description: e.summary,
  url: `${SITE_URL}/events/${e.slug}`, location: e.location || (e.mode === "online" ? "Online" : undefined),
  start: e.starts_at, end: e.ends_at, alarmDaysBefore: 1,
});

/** All-day entry on the deadline, with a reminder a week before. */
export const deadlineCalItem = (o: Opportunity): CalItem => ({
  uid: `deadline-${o.id}@${host}`, title: `Deadline: ${o.title}`, description: `${o.summary}\n\nApply: ${o.official_url || ""}`.trim(),
  url: `${SITE_URL}/opportunities/${o.slug}`, start: o.deadline!, allDay: true, alarmDaysBefore: 7,
});

/** Calendar reminder to check whether a closed opportunity has reopened (date is an estimate). */
export const reopenCheckCalItem = (o: Opportunity): CalItem => ({
  uid: `reopen-${o.id}@${host}`, title: `Check if it has reopened: ${o.title}`,
  description: `Estimated opening of the next round (last deadline was ${o.deadline}). Check the official page, or the listing on Optimistic Scholar.\n\nOfficial page: ${o.official_url || "see listing"}`,
  url: `${SITE_URL}/opportunities/${o.slug}`, start: nextRoundEstimate(o.deadline!), allDay: true, alarmDaysBefore: 1,
});
