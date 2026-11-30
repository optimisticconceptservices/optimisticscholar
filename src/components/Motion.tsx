"use client";

import { MotionConfig, motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";

/** One easing curve for the whole site so every movement feels related. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Respects the visitor's "reduce motion" setting everywhere below it. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ duration: 0.5, ease: EASE }}>{children}</MotionConfig>;
}

/** Each page glides in when you navigate to it. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
      {children}
    </motion.div>
  );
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

/** A list whose children arrive one after another as it scrolls into view. */
export function Stagger({ children, className, gap = 0.07, ...rest }: { children: ReactNode; className?: string; gap?: number } & HTMLMotionProps<"div">) {
  return (
    <motion.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }} {...rest}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className}
      variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}>
      {children}
    </motion.div>
  );
}

/** Gentle spring lift on hover and press, for cards. */
export function Lift({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} whileHover={{ y: -4 }} whileTap={{ scale: 0.985 }} transition={{ type: "spring", stiffness: 380, damping: 26 }}>
      {children}
    </motion.div>
  );
}
