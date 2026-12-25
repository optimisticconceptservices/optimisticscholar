"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { COMMUNITY_CHANNELS, MEMBER_BENEFITS } from "@/lib/community";
import { NewsletterForm } from "./Forms";
import { Icon } from "./Icon";
import { EASE } from "./Motion";
import { track } from "./Analytics";

/** Pages where an invitation would get in the way. */
const SKIP = ["/newsletter", "/submit", "/contact", "/testimonials", "/share-your-story", "/privacy", "/terms", "/disclaimer"];
const SNOOZE_DAYS = 14;

function canShow(pathname: string) {
  if (SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false;
  try {
    if (localStorage.getItem("os_subscribed")) return false;
    const snoozed = Number(localStorage.getItem("os_join_snoozed") || 0);
    if (snoozed && Date.now() - snoozed < SNOOZE_DAYS * 86_400_000) return false;
    if (sessionStorage.getItem("os_join_shown")) return false;
  } catch { /* storage blocked: still fine to show once */ }
  return true;
}

/**
 * Invitation to join the community. Appears only after real engagement (half the
 * page read, 45 seconds on site, or a desktop exit intent), at most once per visit,
 * and not again for 14 days after "Not now". On phones it is a small bottom card
 * rather than a full-screen pop-up (Google penalises intrusive mobile interstitials).
 */
export function JoinPrompt() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const started = useRef(Date.now());
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  const show = useCallback(() => {
    if (open || !canShow(location.pathname) || document.querySelector("dialog[open]")) return;
    opener.current = document.activeElement;
    try { sessionStorage.setItem("os_join_shown", "1"); } catch { /* ignore */ }
    setOpen(true);
    track("popup_shown");
  }, [open]);

  const close = useCallback((snooze: boolean) => {
    setOpen(false);
    track(localStorage.getItem("os_subscribed") ? "popup_joined" : "popup_dismissed");
    if (snooze) { try { localStorage.setItem("os_join_snoozed", String(Date.now())); } catch { /* ignore */ } }
    (opener.current as HTMLElement | null)?.focus?.();
  }, []);

  // Triggers: scroll depth, time on site, desktop exit intent.
  useEffect(() => {
    if (!canShow(pathname)) return;
    const onScroll = () => {
      const depth = (scrollY + innerHeight) / document.documentElement.scrollHeight;
      if (depth > 0.55 && Date.now() - started.current > 12_000) show();
    };
    const onLeave = (e: MouseEvent) => {
      if (e.clientY <= 0 && !e.relatedTarget && innerWidth >= 768 && Date.now() - started.current > 10_000) show();
    };
    const timer = setTimeout(show, 45_000);
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onLeave);
    return () => { clearTimeout(timer); removeEventListener("scroll", onScroll); document.removeEventListener("mouseout", onLeave); };
  }, [pathname, show]);

  // Close when navigating to a page where it should not show.
  useEffect(() => { if (open && SKIP.some((p) => pathname.startsWith(p))) setOpen(false); }, [pathname, open]);

  // Keyboard: Escape closes; focus starts in the email field.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => panel.current?.querySelector<HTMLInputElement>('input[type="email"]')?.focus(), 250);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(true); };
    document.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); document.removeEventListener("keydown", onKey); };
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Dim the page on larger screens only; on phones the card sits at the bottom. */}
          <motion.div key="backdrop" aria-hidden onClick={() => close(true)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] hidden bg-navy-dark/50 backdrop-blur-[2px] md:block" />
          <motion.div key="panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby="join-title" data-lenis-prevent
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.3, ease: EASE }}
            className="fixed inset-x-3 bottom-3 z-[71] max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-pop)] sm:p-6 md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[min(560px,calc(100vw-2rem))] md:-translate-x-1/2 md:-translate-y-1/2 md:p-8">
            <button type="button" onClick={() => close(true)} aria-label="Close"
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-ink-3 hover:bg-soft hover:text-navy">
              <Icon name="close" size={18} />
            </button>
            <p className="pr-10 text-xs font-semibold uppercase tracking-[0.16em] text-red">Free community</p>
            <h2 id="join-title" className="mt-2 pr-8 text-2xl leading-tight sm:text-[1.7rem]">Get new scholarships before they close</h2>
            <ul className="mt-4 hidden space-y-2 sm:block">
              {MEMBER_BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm text-ink"><Icon name="check" size={18} weight="fill" className="mt-0.5 text-ok" />{b}</li>
              ))}
            </ul>
            <div className="mt-5"><NewsletterForm source="popup" button="Join free" compact /></div>
            {COMMUNITY_CHANNELS.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {COMMUNITY_CHANNELS.map((c) => (
                  <a key={c.name} href={c.href} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm"><Icon name={c.icon} size={15} weight="fill" />{c.name}</a>
                ))}
              </div>
            )}
            <button type="button" onClick={() => close(true)} className="mt-4 text-sm font-medium text-ink-3 underline underline-offset-4 hover:text-navy">Not now</button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
