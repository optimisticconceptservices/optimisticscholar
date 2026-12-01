import { IJCRIC, withUtm } from "@/lib/network";
import { Icon } from "./Icon";

/** "Publish your research" invitation to the sister journal, shown where researchers are. */
export function IjcricCallout({ placement }: { placement: string }) {
  return (
    <aside aria-label="Publish your research" className="reveal flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-soft text-navy"><Icon name="book" size={24} weight="duotone" /></span>
        <div>
          <p className="font-serif text-xl text-navy">Ready to publish your research?</p>
          <p className="mt-1 text-sm text-ink-2">
            Our sister journal <strong className="text-ink">{IJCRIC.short}</strong> is peer-reviewed, published with {IJCRIC.partner}, and appears {IJCRIC.schedule}.
          </p>
        </div>
      </div>
      <a href={withUtm(IJCRIC.journalUrl, placement)} target="_blank" rel="noopener" data-track="partner" data-track-value="ijcric"
        className="btn btn-navy btn-sm shrink-0">Visit {IJCRIC.short} <Icon name="external" size={15} /></a>
    </aside>
  );
}
