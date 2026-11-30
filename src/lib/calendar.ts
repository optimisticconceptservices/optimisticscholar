/** Calendar helpers: .ics files (Apple, Outlook, any app) and Google Calendar links. */

/** "2026-12-09T14:00" → "20261209T140000"; "2026-12-09" → "20261209". Times stay as entered (floating). */
function stamp(d: string) {
  const day = d.slice(0, 10).replace(/-/g, "");
  return d.length > 10 ? `${day}T${d.slice(11, 16).replace(":", "")}00` : day;
}

function addDays(d: string, n: number) {
  const t = new Date(`${d.slice(0, 10)}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

function addHours(d: string, n: number) {
  const t = new Date(`${d.slice(0, 16)}:00Z`);
  t.setUTCHours(t.getUTCHours() + n);
  return t.toISOString().slice(0, 16);
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Folds long lines as the iCalendar spec requires. */
const fold = (line: string) => line.match(/.{1,73}/g)!.join("\r\n ");

export interface CalItem {
  uid: string; title: string; description: string; url: string; location?: string;
  start: string; end?: string | null; allDay?: boolean; alarmDaysBefore?: number;
}

function range(c: CalItem): [string, string] {
  if (c.allDay || c.start.length <= 10) return [stamp(c.start), stamp(addDays(c.end ?? c.start, 1))];
  return [stamp(c.start), stamp(c.end && c.end.length > 10 ? c.end : addHours(c.start, 2))];
}

export function icsFile(c: CalItem) {
  const [s, e] = range(c);
  const dateOnly = s.length === 8;
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Optimistic Scholar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${c.uid}`, `DTSTAMP:${now}`,
    dateOnly ? `DTSTART;VALUE=DATE:${s}` : `DTSTART:${s}`,
    dateOnly ? `DTEND;VALUE=DATE:${e}` : `DTEND:${e}`,
    `SUMMARY:${esc(c.title)}`, `DESCRIPTION:${esc(`${c.description}\n\n${c.url}`)}`, `URL:${c.url}`,
    ...(c.location ? [`LOCATION:${esc(c.location)}`] : []),
    ...(c.alarmDaysBefore ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(c.title)}`, `TRIGGER:-P${c.alarmDaysBefore}D`, "END:VALARM"] : []),
    "END:VEVENT", "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(c: CalItem) {
  const [s, e] = range(c);
  const p = new URLSearchParams({ action: "TEMPLATE", text: c.title, dates: `${s}/${e}`, details: `${c.description}\n\n${c.url}` });
  if (c.location) p.set("location", c.location);
  return `https://calendar.google.com/calendar/render?${p}`;
}

export function icsResponse(c: CalItem, filename: string) {
  return new Response(icsFile(c), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}.ics"` },
  });
}
