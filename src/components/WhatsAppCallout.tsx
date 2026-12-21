import { Icon } from "./Icon";
import { WHATSAPP_GROUP } from "@/lib/community";

/**
 * Invitation to the Optimistic Scholar WhatsApp group, shown inside articles, listings and opportunity pages.
 * Its layout follows the width of the box itself (@container), so it also fits narrow side columns.
 */
export function WhatsAppCallout({ placement, compact = false, className = "" }: { placement: string; compact?: boolean; className?: string }) {
  return (
    <aside aria-label="Join our WhatsApp group" className={`not-prose @container rounded-2xl border border-[#25D366]/40 bg-[#25D366]/10 p-5 ${className}`}>
      <div className="flex flex-col gap-4 @md:flex-row @md:items-center">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#25D366] text-white"><Icon name="whatsapp" size={26} weight="fill" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">Get new scholarships on WhatsApp</p>
        {!compact && <p className="mt-1 text-sm text-ink-2">Join our free WhatsApp group for verified scholarships, grants and deadline reminders, shared as soon as we check them.</p>}
      </div>
      <a href={WHATSAPP_GROUP} target="_blank" rel="noopener noreferrer" data-track="community" data-track-value={`whatsapp-${placement}`}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#1a9e4b] px-5 text-sm font-semibold text-white hover:bg-[#168a41]">
        Join the group <Icon name="arrow" size={14} />
      </a>
      </div>
    </aside>
  );
}
