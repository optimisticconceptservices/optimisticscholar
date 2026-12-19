"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

/**
 * Christmas and New Year greeting with light snowfall.
 * Shows from 1 December to 6 January (the visitor's own date) and switches itself off on 7 January,
 * every year, with no code change. Built to stay out of the way:
 *  - nothing renders on the server, so cached pages never show it out of season and nothing shifts the layout;
 *  - the snow is drawn on one canvas that ignores clicks, stops after ~25 seconds and pauses in hidden tabs;
 *  - no snow for visitors who ask for reduced motion; the greeting can be closed and stays closed for the season.
 */
type Season = { key: string; title: string; text: string; icon: "tree" | "sparkle" };

function seasonFor(d: Date): Season | null {
  const m = d.getMonth() + 1, day = d.getDate(), y = d.getFullYear();
  if (m === 12 && day <= 30) {
    return { key: `xmas-${y}`, icon: "tree", title: day === 25 ? "Merry Christmas!" : "Merry Christmas",
      text: "Wishing you joy, rest and a happy new year from all of us at Optimistic Scholar." };
  }
  if ((m === 12 && day === 31) || (m === 1 && day <= 6)) {
    const year = m === 12 ? y + 1 : y;
    return { key: `xmas-${year - 1}`, icon: "sparkle", title: `Happy New Year ${year}`,
      text: "May this be your year of new opportunities. We will keep finding them for you." };
  }
  return null;
}

function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    addEventListener("resize", resize);
    const count = innerWidth < 640 ? 28 : 55;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * -innerHeight, r: 1 + Math.random() * 2.6,
      v: 0.4 + Math.random() * 0.9, drift: Math.random() * Math.PI * 2,
    }));
    const dark = document.documentElement.classList.contains("dark");
    const color = dark ? "255,255,255" : "148,170,205";
    const started = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const fading = Math.max(0, Math.min(1, (27_000 - (now - started)) / 4000)); // fade out after ~23 s
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const f of flakes) {
        f.y += f.v; f.drift += 0.01; f.x += Math.sin(f.drift) * 0.35;
        if (f.y > innerHeight + 5) { f.y = -5; f.x = Math.random() * innerWidth; }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color},${(0.35 + f.r / 6) * fading})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (fading > 0) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    frame = requestAnimationFrame(draw);
    const onVis = () => { if (document.hidden) cancelAnimationFrame(frame); else frame = requestAnimationFrame(draw); };
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[55] h-full w-full" />;
}

export function SeasonalGreeting() {
  const [season, setSeason] = useState<Season | null>(null);
  const [open, setOpen] = useState(false);
  const [snow, setSnow] = useState(false);

  useEffect(() => {
    const s = seasonFor(new Date());
    if (!s) return;
    setSeason(s);
    let closed = false;
    try { closed = localStorage.getItem("season-closed") === s.key; } catch { /* storage blocked */ }
    if (!closed) setTimeout(() => setOpen(true), 1200);
    let once = false;
    try { once = sessionStorage.getItem("season-snow") === "1"; sessionStorage.setItem("season-snow", "1"); } catch { /* storage blocked */ }
    if (!once && !matchMedia("(prefers-reduced-motion: reduce)").matches) setSnow(true);
  }, []);

  if (!season) return null;
  const close = () => {
    setOpen(false);
    try { localStorage.setItem("season-closed", season.key); } catch { /* storage blocked */ }
  };

  return (
    <>
      {snow && <Snow />}
      {open && (
        <div role="status" aria-live="polite"
          className="season-toast lift-over-bar fixed bottom-5 left-4 z-[45] flex max-w-[calc(100vw-6.5rem)] items-start gap-3 rounded-2xl border border-line bg-surface/95 p-4 pr-10 shadow-[var(--shadow-pop)] backdrop-blur sm:bottom-8 sm:left-8 sm:max-w-sm">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red/10 text-red">
            <Icon name={season.icon} size={22} weight="duotone" />
          </span>
          <div>
            <p className="font-serif text-lg leading-tight text-navy">{season.title}</p>
            <p className="mt-1 text-sm leading-snug text-ink-2">{season.text}</p>
          </div>
          <button type="button" onClick={close} aria-label="Close greeting"
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-soft hover:text-navy">
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </>
  );
}
