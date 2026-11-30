"use client";

import { ReactLenis, type LenisRef } from "lenis/react";
import { useEffect, useRef } from "react";
import "lenis/dist/lenis.css";

type Scroller = { scrollTo: (target: number | string | HTMLElement, opts?: { offset?: number; immediate?: boolean }) => void };

/** Scroll to a position, gliding with Lenis when it is active. Used by "back to top". */
export function scrollToPosition(target: number | string) {
  const lenis = (window as unknown as { __osLenis?: Scroller }).__osLenis;
  if (lenis) lenis.scrollTo(target, { offset: typeof target === "string" ? -96 : 0 });
  else if (typeof target === "number") window.scrollTo({ top: target, behavior: "smooth" });
  else document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
}

/**
 * Smooth mouse-wheel scrolling (Lenis). Touch devices keep native scrolling,
 * and visitors who ask for reduced motion get normal scrolling.
 * In-page anchor links glide to their target, clearing the sticky header.
 */
export function SmoothScroll() {
  const ref = useRef<LenisRef>(null);
  useEffect(() => {
    // Lenis starts slightly after this component mounts, so wait for it before sharing it.
    const w = window as unknown as { __osLenis?: Scroller };
    let tries = 0;
    const timer = setInterval(() => {
      const lenis = ref.current?.lenis;
      if (lenis || ++tries > 40) {
        if (lenis) w.__osLenis = lenis as unknown as Scroller;
        clearInterval(timer);
      }
    }, 50);
    return () => { clearInterval(timer); delete w.__osLenis; };
  }, []);
  return (
    <ReactLenis root ref={ref} options={{
      lerp: 0.12,                 // gentle easing; higher = snappier
      wheelMultiplier: 1,
      smoothWheel: true,
      anchors: { offset: -96 },
      stopInertiaOnNavigate: true,
      respectReducedMotion: true,
      // Let scrollable panels (menus, text areas) scroll natively.
      prevent: (node) => node.closest?.("[data-lenis-prevent], #mobile-nav, pre, textarea") !== null,
    }} />
  );
}
