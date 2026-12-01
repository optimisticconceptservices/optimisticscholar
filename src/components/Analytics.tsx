"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

/**
 * Privacy-friendly usage counting (see /api/t): page views, searches, genuine
 * article reads, and clicks on elements marked data-track="apply|share|calendar|reminder".
 * No cookies or storage are used.
 */
type Page = { kind: string; slug: string };

function pageOf(pathname: string): Page {
  const m = /^\/(opportunities|articles|events)\/([^/]+)$/.exec(pathname);
  if (m && m[2] !== "closed") return { kind: { opportunities: "opportunity", articles: "article", events: "event" }[m[1] as "articles"], slug: m[2]! };
  if (pathname === "/") return { kind: "home", slug: "" };
  if (/^\/(opportunities|articles|events|research|knowledge|learning|testimonials)(\/closed)?$/.test(pathname)) return { kind: "listing", slug: pathname.slice(1) };
  return { kind: "page", slug: "" };
}

function send(payload: Record<string, unknown>) {
  try {
    const body = JSON.stringify(payload);
    if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
      fetch("/api/t", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch { /* never let analytics break the page */ }
}

/** Record a named event from code (e.g. the join pop-up). */
export function track(name: string, value = "") {
  send({ t: "event", name, value, ...pageOf(location.pathname) });
}

function Tracker() {
  const pathname = usePathname();
  const search = useSearchParams();
  const q = search.get("q") ?? "";

  // One view per page (or per new search), sent after the page has rendered.
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const page = pageOf(pathname);
    const t = setTimeout(() => {
      const el = document.querySelector<HTMLElement>("[data-search-results]");
      const results = el?.dataset.searchResults !== undefined ? Number(el.dataset.searchResults) : undefined;
      send({ t: "view", path: pathname, ...page, ref: document.referrer, q, ...(q && Number.isInteger(results) ? { results } : {}) });
    }, 300);
    return () => clearTimeout(t);
  }, [pathname, q]);

  // A "read": the reader reaches the end of an article after at least 15 seconds.
  useEffect(() => {
    const page = pageOf(pathname);
    if (page.kind !== "article") return;
    const started = Date.now();
    let sent = false;
    const check = () => {
      const body = document.getElementById("article-body");
      if (sent || !body) return;
      const end = body.getBoundingClientRect().bottom;
      if (end < innerHeight * 1.05 && Date.now() - started > 15_000) { sent = true; send({ t: "event", name: "read", ...page }); }
    };
    const timer = setInterval(check, 4000);
    addEventListener("scroll", check, { passive: true });
    return () => { clearInterval(timer); removeEventListener("scroll", check); };
  }, [pathname]);

  // Clicks on anything marked data-track.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-track]") as HTMLElement | null;
      if (!el) return;
      send({ t: "event", name: el.dataset.track, value: el.dataset.trackValue ?? "", ...pageOf(location.pathname) });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}

export function Analytics() {
  // useSearchParams needs a Suspense boundary so pages can still be rendered statically.
  return <Suspense fallback={null}><Tracker /></Suspense>;
}
