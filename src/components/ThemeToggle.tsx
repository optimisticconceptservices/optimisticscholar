"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

/** Sun/moon switch. Remembers the choice; until one is made, the site follows the device setting. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch { /* private mode */ }
  };

  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}
      className={`grid h-11 w-11 place-items-center overflow-hidden rounded-full border border-line text-navy hover:border-navy/40 hover:bg-soft ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={dark ? "moon" : "sun"} className="grid place-items-center"
          initial={{ rotate: -90, opacity: 0, scale: 0.6 }} animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={{ rotate: 90, opacity: 0, scale: 0.6 }} transition={{ duration: 0.22 }}>
          <Icon name={dark ? "moon" : "sun"} size={20} />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
