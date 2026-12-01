import type { CalItem } from "@/lib/calendar";
import { googleCalendarUrl } from "@/lib/calendar";

/** "Add to Google Calendar" + downloadable .ics for Apple/Outlook. */
export function CalendarButtons({ item, icsHref, label = "Add to calendar" }: { item: CalItem; icsHref: string; label?: string }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-navy">{label}</p>
      <div className="grid grid-cols-2 gap-2">
        <a href={googleCalendarUrl(item)} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm" data-track="calendar" data-track-value="google">Google</a>
        <a href={icsHref} className="btn btn-outline btn-sm" download data-track="calendar" data-track-value="ics">Apple / Outlook</a>
      </div>
    </div>
  );
}
