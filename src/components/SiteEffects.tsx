"use client";

import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { EASE } from "./Motion";

/** Site-wide: header shadow once you scroll, and an animated "back to top" button. */
export function SiteEffects() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => {
      const y = window.scrollY;
      root.toggleAttribute("data-scrolled", y > 8);
      setShowTop(y > 700);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {showTop && (
        <motion.button key="top" type="button" aria-label="Back to top"
          initial={{ opacity: 0, y: 16, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.8 }}
          whileHover={{ y: -3 }} whileTap={{ scale: 0.9 }} transition={{ type: "spring", stiffness: 420, damping: 28 }}
          onClick={() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
          className="fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-navy text-white shadow-[var(--shadow-pop)] hover:bg-red sm:bottom-8 sm:right-8">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M6 11l6-6 6 6" /></svg>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/**
 * Fades `.reveal` / `.reveal-stagger` sections up as they scroll into view.
 * Rendered at the end of each page (see the site template), so it only runs
 * once that page has fully loaded — never touching the page while React is still attaching to it.
 */
export function RevealScan() {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not([data-in]), .reveal-stagger:not([data-in])");
    const show = (el: Element) => el.setAttribute("data-in", "");
    if (!("IntersectionObserver" in window)) { els.forEach(show); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}

/** Spring-smoothed bar across the top showing how far through an article the reader is. */
export function ReadingProgress({ target = "article" }: { target?: string }) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => { ref.current = document.querySelector<HTMLElement>(target); }, [target]);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 90px", "end 60%"] });
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });
  return <motion.div aria-hidden style={{ scaleX }} className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-red to-navy" />;
}

/** "On this page" list with a marker that slides to the section being read. */
export function TableOfContents({ items }: { items: { id: string; text: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id);
    }, { rootMargin: "-90px 0px -65% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <ul className="space-y-1 border-l border-line">
      {items.map((h) => (
        <li key={h.id} className="relative">
          {active === h.id && <motion.span layoutId="toc-marker" aria-hidden className="absolute -left-px inset-y-0 w-0.5 bg-red" transition={{ duration: 0.35, ease: EASE }} />}
          <a href={`#${h.id}`} aria-current={active === h.id ? "location" : undefined}
            className={`block py-1 pl-3 transition-colors ${active === h.id ? "font-medium text-navy" : "text-ink-2 hover:text-navy"}`}>
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  );
}
