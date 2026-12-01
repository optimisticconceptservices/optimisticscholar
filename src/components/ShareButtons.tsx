"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "./Icon";

type Net = { name: string; color: string; icon: IconName; href: (url: string, title: string) => string };

const e = encodeURIComponent;

const NETWORKS: Net[] = [
  { name: "WhatsApp", color: "#25D366", icon: "whatsapp", href: (u, t) => `https://wa.me/?text=${e(`${t}\n${u}`)}` },
  { name: "X", color: "#000000", icon: "x", href: (u, t) => `https://x.com/intent/post?text=${e(t)}&url=${e(u)}` },
  { name: "Facebook", color: "#1877F2", icon: "facebook", href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${e(u)}` },
  { name: "LinkedIn", color: "#0A66C2", icon: "linkedin", href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(u)}` },
  { name: "Telegram", color: "#229ED9", icon: "telegram", href: (u, t) => `https://t.me/share/url?url=${e(u)}&text=${e(t)}` },
  { name: "Email", color: "#E51B23", icon: "mail", href: (u, t) => `mailto:?subject=${e(t)}&body=${e(`I thought you might find this useful:\n\n${t}\n${u}`)}` },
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

  const size = compact ? 17 : 19;
  const btn = `grid ${compact ? "h-9 w-9" : "h-10 w-10"} place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-transparent hover:text-white`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {label && !native && <span className={`text-sm font-semibold text-navy ${compact ? "w-full" : "mr-1"}`}>{label}</span>}
      {native && (
        <button type="button" onClick={shareNative} className="btn btn-navy btn-sm" data-track="share" data-track-value="native">
          <Icon name="share" size={17} /> Share
        </button>
      )}
      {NETWORKS.map((n) => (
        <a key={n.name} href={n.href(url, title)} target={n.name === "Email" ? undefined : "_blank"} rel="noopener noreferrer"
          aria-label={`Share on ${n.name}`} title={`Share on ${n.name}`} data-track="share" data-track-value={n.name}
          className={`${btn} hover:bg-(--brand)`} style={{ ["--brand" as string]: n.color }}>
          <Icon name={n.icon} size={size} weight={n.icon === "mail" ? "regular" : "fill"} />
        </a>
      ))}
      <button type="button" onClick={copy} aria-label="Copy link" title="Copy link" data-track="share" data-track-value="copy-link" className={`${btn} hover:bg-navy`}>
        <Icon name="link" size={size} />
      </button>
      <div role="status" aria-live="polite">
        <AnimatePresence>
          {toast && (
            <motion.span key={toast} initial={{ opacity: 0, y: 12, x: "-50%" }} animate={{ opacity: 1, y: 0, x: "-50%" }} exit={{ opacity: 0, y: 8, x: "-50%" }}
              transition={{ duration: 0.2 }}
              className="fixed bottom-24 left-1/2 z-50 rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white shadow-[var(--shadow-pop)]">{toast}</motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
