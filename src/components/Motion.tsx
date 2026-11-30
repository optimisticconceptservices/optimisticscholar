"use client";

import { MotionConfig, motion } from "framer-motion";
import type { ReactNode } from "react";

/** One easing curve for the whole site so every movement feels related. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Respects the visitor's "reduce motion" setting everywhere below it. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ duration: 0.5, ease: EASE }}>{children}</MotionConfig>;
}

/** Fades content up on load (hero) or when scrolled into view (`inView`). */
export function FadeIn({ children, delay = 0, y = 18, inView = false, className, as = "div" }: {
  children: ReactNode; delay?: number; y?: number; inView?: boolean; className?: string; as?: "div" | "section" | "li" | "p";
}) {
  const M = motion[as] as typeof motion.div;
  const target = { opacity: 1, y: 0 };
  return (
    <M className={className} initial={{ opacity: 0, y }}
      {...(inView ? { whileInView: target, viewport: { once: true, margin: "0px 0px -8% 0px" } } : { animate: target })}
      transition={{ duration: 0.6, delay, ease: EASE }}>
      {children}
    </M>
  );
}
