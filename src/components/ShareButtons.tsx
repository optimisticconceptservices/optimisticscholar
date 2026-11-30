"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

type Net = { name: string; color: string; icon: React.ReactNode; href: (url: string, title: string) => string };

const e = encodeURIComponent;

/* Simple, recognisable brand glyphs (24×24, filled). */
const NETWORKS: Net[] = [
  {
    name: "WhatsApp", color: "#25D366",
    href: (u, t) => `https://wa.me/?text=${e(`${t}\n${u}`)}`,
    icon: <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1 .1-1.2l-.5-.4Z" />,
  },
  {
    name: "X", color: "#000000",
    href: (u, t) => `https://x.com/intent/post?text=${e(t)}&url=${e(u)}`,
    icon: <path d="M18.2 2.3h3.3l-7.2 8.3 8.5 11.2h-6.7l-5.2-6.8-6 6.8H1.7l7.7-8.8L1.3 2.3H8l4.7 6.2 5.5-6.2Zm-1.2 17.5h1.9L7.1 4.1H5.1l11.9 15.7Z" />,
  },
  {
    name: "Facebook", color: "#1877F2",
    href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${e(u)}`,
    icon: <path d="M13.5 21.8v-8h2.7l.4-3.2h-3.1V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.3a22 22 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.3H7.6v3.2h2.7v8h3.2Z" />,
  },
  {
    name: "LinkedIn", color: "#0A66C2",
    href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(u)}`,
    icon: <path d="M4.98 3.5a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2ZM3.2 9h3.6v11.8H3.2V9Zm5.8 0h3.4v1.6h.1c.5-.9 1.7-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5v6.6h-3.6v-5.8c0-1.4 0-3.2-1.9-3.2s-2.2 1.5-2.2 3.1v5.9H9V9Z" />,
  },
  {
    name: "Telegram", color: "#229ED9",
    href: (u, t) => `https://t.me/share/url?url=${e(u)}&text=${e(t)}`,
    icon: <path d="M21.4 3.6 2.9 10.7c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.8-1.4-1.6ZM9.6 14l8.6-5.4c.4-.3.8-.1.5.2l-7.1 6.4-.3 3.3L9.6 14Z" />,
  },
  {
    name: "Email", color: "#E51B23",
    href: (u, t) => `mailto:?subject=${e(t)}&body=${e(`I thought you might find this useful:\n\n${t}\n${u}`)}`,
    icon: <path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm9 7.6L4 7.4V17h16V7.4l-8 5.2ZM5 7l7 4.5L19 7H5Z" />,
  },
];

/**
 * Share row: native share sheet on phones, plus direct links to the main
 * networks and a copy-link button. No third-party scripts are loaded.
 */
export function ShareButtons({ path, title, label = "Share", compact = false }: { path: string; title: string; label?: string; compact?: boolean }) {
  const canonical = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") + path;
  const [url, setUrl] = useState(canonical);
  const [native, setNative] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    setUrl(window.location.origin + path);
    setNative(typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches);
  }, [path]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setToast("Link copied"); }
    catch { setToast("Couldn't copy — copy it from the address bar"); }
  };
  const shareNative = async () => {
    try { await navigator.share({ title, url }); } catch { /* user cancelled */ }
  };

  const btn = `group grid ${compact ? "h-9 w-9" : "h-10 w-10"} place-items-center rounded-full border border-line bg-surface text-ink-2 transition hover:-translate-y-0.5 hover:border-transparent hover:text-white hover:shadow-md`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {label && !native && <span className={`text-sm font-semibold text-navy ${compact ? "w-full" : "mr-1"}`}>{label}</span>}
      {native && (
        <button type="button" onClick={shareNative} className="btn btn-navy btn-sm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v14" /></svg>
          Share
        </button>
      )}
      {NETWORKS.map((n) => (
        <a key={n.name} href={n.href(url, title)} target={n.name === "Email" ? undefined : "_blank"} rel="noopener noreferrer"
          aria-label={`Share on ${n.name}`} title={`Share on ${n.name}`}
          className={`${btn} hover:bg-(--brand)`} style={{ ["--brand" as string]: n.color }}>
          <svg width={compact ? 16 : 18} height={compact ? 16 : 18} viewBox="0 0 24 24" fill="currentColor" aria-hidden>{n.icon}</svg>
        </a>
      ))}
      <button type="button" onClick={copy} aria-label="Copy link" title="Copy link"
        className={`${btn} hover:bg-navy`}>
        <svg width={compact ? 16 : 18} height={compact ? 16 : 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>
      </button>
      <div role="status" aria-live="polite">
        <AnimatePresence>
          {toast && (
            <motion.span key={toast} initial={{ opacity: 0, y: 16, x: "-50%", scale: 0.95 }} animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }} exit={{ opacity: 0, y: 10, x: "-50%" }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="fixed bottom-24 left-1/2 z-50 rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white shadow-[var(--shadow-pop)]">{toast}</motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
