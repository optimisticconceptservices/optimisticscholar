"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";
import { EASE } from "./Motion";

type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

const NAV: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Opportunities", href: "/opportunities", children: [
      { label: "Scholarships", href: "/scholarships" },
      { label: "Fellowships", href: "/fellowships" },
      { label: "Research grants", href: "/research-grants" },
      { label: "Academic jobs", href: "/academic-jobs" },
      { label: "Programmes", href: "/programmes" },
      { label: "All opportunities", href: "/opportunities" },
      { label: "Closed (reopen alerts)", href: "/opportunities/closed" },
    ],
  },
  { label: "Research", href: "/research" },
  { label: "Knowledge", href: "/knowledge" },
  { label: "Learning", href: "/learning" },
  { label: "Events", href: "/events" },
  {
    label: "About", href: "/about", children: [
      { label: "About us", href: "/about" },
      { label: "How we verify", href: "/about#how-we-verify" },
      { label: "Scholar stories", href: "/testimonials" },
      { label: "Share your story", href: "/share-your-story" },
      { label: "Our family of services", href: "/our-family" },
      { label: "Suggest an opportunity", href: "/submit" },
      { label: "Newsletter", href: "/newsletter" },
      { label: "Partnerships", href: "/contact?topic=partnership" },
    ],
  },
  { label: "Contact", href: "/contact" },
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center" aria-label="Optimistic Scholar home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light ? "/logo-white.png" : "/logo.png"} alt="Optimistic Scholar" width={672} height={137}
        className={`h-9 w-auto sm:h-11 ${light ? "" : "dark:hidden"}`} />
      {!light && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/logo-white.png" alt="" aria-hidden width={672} height={137} className="hidden h-9 w-auto dark:block sm:h-11" />
      )}

    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setOpen(null); setMobile(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobile(false); } };
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(null); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, []);

  const hover = (key: string | null) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(key), key ? 60 : 160);
  };
  const base = (href: string) => href.split(/[?#]/)[0]!;
  const active = (item: NavItem) => item.href === "/" ? pathname === "/" : !item.href.includes("?") && pathname.startsWith(base(item.href));

  return (
    <header className="site-header sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur transition-shadow duration-300">
      <div ref={wrap} className="mx-auto flex h-[76px] max-w-7xl items-center gap-4 px-4 sm:px-8">
        <Logo />

        <nav aria-label="Main" className="ml-auto hidden xl:block">
          <ul className="flex items-center">
            {NAV.map((item) => (
              <li key={item.label} className="relative"
                onMouseEnter={() => item.children && hover(item.label)} onMouseLeave={() => item.children && hover(null)}>
                {item.children ? (
                  <button type="button" aria-expanded={open === item.label} aria-haspopup="true"
                    onClick={() => setOpen(open === item.label ? null : item.label)}
                    className={`relative flex items-center gap-1 px-3 py-7 text-[0.9rem] font-medium hover:text-red ${active(item) ? "text-navy" : "text-ink"}`}>
                    {item.label}<Icon name="chevron" size={14} className={`transition-transform ${open === item.label ? "rotate-180" : ""}`} />
                    {active(item) && <motion.span layoutId="nav-underline" className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-red" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  </button>
                ) : (
                  <Link href={item.href} aria-current={active(item) ? "page" : undefined}
                    className={`relative block px-3 py-7 text-[0.9rem] font-medium hover:text-red ${active(item) ? "text-navy" : "text-ink"}`}>
                    {item.label}
                    {active(item) && <motion.span layoutId="nav-underline" className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-red" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  </Link>
                )}
                <AnimatePresence>
                {item.children && open === item.label && (
                  <motion.ul initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: EASE }} style={{ transformOrigin: "top left" }}
                    className="absolute left-0 top-full z-50 w-60 rounded-xl border border-line bg-surface p-2 shadow-[var(--shadow-pop)]">
                    {item.children.map((c) => (
                      <li key={c.href}><Link href={c.href} className="block rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-soft hover:text-navy">{c.label}</Link></li>
                    ))}
                  </motion.ul>
                )}
                </AnimatePresence>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 xl:ml-3">
          <ThemeToggle />
          <Link href="/opportunities#search" aria-label="Search opportunities"
            className="grid h-11 w-11 place-items-center rounded-full border border-line text-navy hover:border-navy/40 hover:bg-soft">
            <Icon name="search" />
          </Link>
          <Link href="/opportunities" className="btn btn-red btn-sm hidden h-10 md:inline-flex xl:hidden 2xl:inline-flex">
            Explore Opportunities <Icon name="arrow" size={16} />
          </Link>
          <button type="button" onClick={() => setMobile((v) => !v)} aria-expanded={mobile} aria-controls="mobile-nav"
            aria-label={mobile ? "Close menu" : "Open menu"}
            className="grid h-11 w-11 place-items-center rounded-full border border-line text-navy xl:hidden">
            <Icon name={mobile ? "close" : "menu"} />
          </button>
        </div>
      </div>

      <AnimatePresence>
      {mobile && (
        <motion.nav id="mobile-nav" aria-label="Mobile" key="mobile-nav"
          initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}
          className="max-h-[calc(100vh-76px)] overflow-y-auto border-t border-line bg-surface px-4 xl:hidden">
          <div className="pb-6">
          <ul className="divide-y divide-line">
            {NAV.map((item) => (
              <li key={item.label}>
                {item.children ? (
                  <>
                    <button type="button" aria-expanded={expanded === item.label}
                      onClick={() => setExpanded(expanded === item.label ? null : item.label)}
                      className="flex min-h-12 w-full items-center justify-between text-left text-base font-medium text-ink">
                      {item.label}<Icon name="chevron" className={`transition-transform ${expanded === item.label ? "rotate-180" : ""}`} />
                    </button>
                    {expanded === item.label && (
                      <ul className="pb-3 pl-3">
                        {item.children.map((c) => <li key={c.href}><Link href={c.href} className="block py-2 text-ink-2">{c.label}</Link></li>)}
                      </ul>
                    )}
                  </>
                ) : (
                  <Link href={item.href} className={`flex min-h-12 items-center text-base font-medium ${active(item) ? "text-red" : "text-ink"}`}>{item.label}</Link>
                )}
              </li>
            ))}
          </ul>
          <Link href="/opportunities" className="btn btn-red mt-4 w-full">Explore Opportunities <Icon name="arrow" size={16} /></Link>
          </div>
        </motion.nav>
      )}
      </AnimatePresence>
    </header>
  );
}
