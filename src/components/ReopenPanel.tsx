import type { Opportunity } from "@/lib/data";
import { formatDate, nextRoundEstimate } from "@/lib/format";
import { reopenCheckCalItem } from "@/lib/cal-items";
import { googleCalendarUrl } from "@/lib/calendar";
import { ReopenAlertForm } from "./Forms";
import { Icon } from "./Icon";

/** Shown on a closed opportunity: email alert for the next round, plus a calendar reminder. */
export function ReopenPanel({ o }: { o: Opportunity }) {
  const next = nextRoundEstimate(o.deadline!);
  const cal = reopenCheckCalItem(o);
  return (
    <div id="reopen" className="scroll-mt-28">
      <p className="flex items-center gap-2 font-semibold text-ink"><Icon name="clock" size={18} className="text-red" />Closed on {formatDate(o.deadline)}</p>
      <p className="mt-2 text-sm text-ink-2">
        Many opportunities run every year. The next round is likely to open around <strong className="text-ink">{formatDate(next, { month: "long", year: "numeric" })}</strong> (our estimate).
      </p>
      <div className="mt-4"><ReopenAlertForm opportunityId={o.id} /></div>
      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-sm font-semibold text-navy">Or remind me in my calendar</p>
        <div className="grid grid-cols-2 gap-2">
          <a href={googleCalendarUrl(cal)} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm" data-track="calendar" data-track-value="reopen-google">Google</a>
          <a href={`/opportunities/${o.slug}/reopen-check.ics`} download className="btn btn-outline btn-sm" data-track="calendar" data-track-value="reopen-ics">Apple / Outlook</a>
        </div>
      </div>
    </div>
  );
}
