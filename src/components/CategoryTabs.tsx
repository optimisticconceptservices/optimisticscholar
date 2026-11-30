"use client";

import Link from "next/link";
import { motion } from "framer-motion";

/** Section tabs (All / Research / Knowledge / Learning); the highlight slides between them. */
export function CategoryTabs({ tabs, active }: { tabs: { href: string; label: string; count: number }[]; active: string }) {
  return (
    <nav aria-label="Sections" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-full border border-line bg-surface p-1">
        {tabs.map((t) => {
          const on = active === t.href;
          return (
            <li key={t.href} className="relative">
              {on && <motion.span layoutId="article-tab" className="absolute inset-0 rounded-full bg-navy" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Link href={t.href} aria-current={on ? "page" : undefined}
                className={`relative z-10 flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${on ? "text-white" : "text-ink-2 hover:text-navy"}`}>
                {t.label}
                <span className={`text-xs tabular-nums ${on ? "text-white/70" : "text-ink-3"}`}>{t.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
