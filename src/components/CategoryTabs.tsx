"use client";

import Link from "next/link";
import { motion } from "framer-motion";

/** Category pills; the highlight slides between them. */
export function CategoryTabs({ tabs, active, q }: { tabs: { value: string; label: string; count: number }[]; active: string; q?: string }) {
  return (
    <nav aria-label="Categories" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-full border border-line bg-surface p-1">
        {tabs.map((t) => {
          const on = active === t.value;
          const params = new URLSearchParams({ ...(t.value ? { category: t.value } : {}), ...(q ? { q } : {}) }).toString();
          return (
            <li key={t.value} className="relative">
              {on && <motion.span layoutId="article-tab" className="absolute inset-0 rounded-full bg-navy" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Link href={`/articles${params ? `?${params}` : ""}`} scroll={false} aria-current={on ? "page" : undefined}
                className={`relative z-10 flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${on ? "text-white" : "text-ink-2 hover:text-navy"}`}>
                {t.label}
                <span className={`rounded-full px-1.5 text-xs ${on ? "bg-white/20" : "bg-soft"}`}>{t.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
