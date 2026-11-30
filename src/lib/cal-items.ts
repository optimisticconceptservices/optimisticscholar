import type { EventItem, Opportunity } from "./data";
import type { CalItem } from "./calendar";
import { SITE_URL } from "./format";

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
