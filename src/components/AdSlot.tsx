"use client";

import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/ads";

declare global { interface Window { adsbygoogle?: unknown[] } }

/**
 * A clearly labelled AdSense unit. Renders nothing until AdSense is configured,
 * so there are never empty boxes. Placed away from buttons and links to avoid accidental clicks (AdSense policy).
 */
export function AdSlot({ slot, format = "auto", className = "" }: { slot: string; format?: "auto" | "fluid" | "rectangle" | "horizontal"; className?: string }) {
  const pushed = useRef(false);
  useEffect(() => {
    if (!ADS_ENABLED || !slot || pushed.current) return;
    pushed.current = true;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* blocked by an ad blocker */ }
  }, [slot]);
  if (!ADS_ENABLED || !slot) return null;
  return (
    <aside aria-label="Advertisement" className={`my-10 ${className}`}>
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-3">Advertisement</p>
      <ins className="adsbygoogle block min-h-[100px]" style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT} data-ad-slot={slot} data-ad-format={format} data-full-width-responsive="true" />
    </aside>
  );
}
