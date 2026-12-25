"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { seasonFor, type Occasion, type Season } from "@/lib/season";
import { Icon } from "./Icon";
import { SeasonalArt } from "./SeasonalArt";

/**
 * Christmas, Boxing Day and New Year greetings. The dates and words are in src/lib/season.ts.
 * Built to stay out of the way:
 *  - nothing renders on the server, so cached pages never show it out of season and nothing shifts the layout;
 *  - the special days open a full card once, on the home page only. Elsewhere it is a small note, because
 *    people arriving from Google came to read (and Google marks down pages covered by pop-ups);
 *  - the snow, confetti and fireworks ignore clicks, stop by themselves and pause in hidden tabs;
 *  - no movement for visitors who ask for reduced motion; whatever is closed stays closed.
 */
type Look = { card: string; title: string; text: string; accent: string; onAccent: string; name: string };
const LOOKS: Record<Occasion, Look> = {
  christmas: { name: "Merry Christmas", card: "#0f3d35", title: "#ffe9b0", text: "#e9f2ec", accent: "#ffd45e", onAccent: "#0b2f2a" },
  boxing: { name: "Happy Boxing Day", card: "#fff8e8", title: "#a50f16", text: "#4a2a1c", accent: "#c8141b", onAccent: "#ffffff" },
  both: { name: "Season's greetings", card: "#6d1422", title: "#ffe9b0", text: "#fbeceb", accent: "#ffd45e", onAccent: "#5a0f1c" },
  newyear: { name: "Happy New Year", card: "#0a1647", title: "#ffd45e", text: "#dfe6ff", accent: "#ffd45e", onAccent: "#050d2e" },
};

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string) => { try { localStorage.setItem(k, "1"); } catch { /* storage blocked */ } };

type Mode = "snow" | "confetti" | "fireworks";
type Bit = { x: number; y: number; vx: number; vy: number; r: number; a: number; life: number; color: string };
const PARTY = ["229,27,35", "31,122,85", "19,52,143", "233,185,73"];
const SPARKS = ["255,212,94", "255,107,114", "143,179,255", "255,255,255"];

/** Light falling snow, paper confetti or fireworks on one canvas, for about 25 seconds. */
function Effects({ mode, className }: { mode: Mode; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    addEventListener("resize", resize);
    const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]!;
    const small = innerWidth < 640;
    const snowColor = document.documentElement.classList.contains("dark") || className.includes("absolute") ? "255,255,255" : "148,170,205";
    let bits: Bit[] = mode === "fireworks" ? [] : Array.from({ length: small ? 28 : 55 }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * -innerHeight, vx: 0, a: Math.random() * Math.PI * 2, life: 1,
      r: mode === "snow" ? 1 + Math.random() * 2.6 : 3 + Math.random() * 3,
      vy: mode === "snow" ? 0.4 + Math.random() * 0.9 : 0.9 + Math.random() * 1.3,
      color: mode === "snow" ? snowColor : pick(PARTY),
    }));
    const started = performance.now();
    let frame = 0, nextBurst = 0;
    const draw = (now: number) => {
      const fading = Math.max(0, Math.min(1, (27_000 - (now - started)) / 4000));
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (mode === "fireworks" && now > nextBurst && fading === 1) {
        nextBurst = now + 700 + Math.random() * 900;
        const x = innerWidth * (0.08 + Math.random() * 0.84), y = innerHeight * (0.08 + Math.random() * 0.4), color = pick(SPARKS);
        const n = small ? 26 : 44, power = 1.4 + Math.random() * 1.6;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, v = power * (0.6 + Math.random() * 0.5);
          bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.2 + Math.random() * 1.2, a: 0, life: 1, color });
        }
      }
      for (const b of bits) {
        if (mode === "fireworks") { b.x += b.vx; b.y += b.vy; b.vx *= 0.985; b.vy = b.vy * 0.985 + 0.014; b.life -= 0.011; }
        else {
          b.y += b.vy; b.a += mode === "snow" ? 0.01 : 0.04; b.x += Math.sin(b.a) * (mode === "snow" ? 0.35 : 0.8);
          if (b.y > innerHeight + 8) { b.y = -8; b.x = Math.random() * innerWidth; }
        }
        ctx.fillStyle = `rgba(${b.color},${Math.max(0, mode === "snow" ? 0.35 + b.r / 6 : mode === "confetti" ? 0.85 : b.life) * fading})`;
        if (mode === "confetti") {
          ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillRect(-b.r, -b.r / 2, b.r * 2, b.r * (0.35 + Math.abs(Math.cos(b.a)) * 0.65)); ctx.restore();
        } else { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); }
      }
      if (mode === "fireworks") bits = bits.filter((b) => b.life > 0);
      if (fading > 0) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    frame = requestAnimationFrame(draw);
    const onVis = () => { cancelAnimationFrame(frame); if (!document.hidden) frame = requestAnimationFrame(draw); };
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVis); };
  }, [mode, className]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none h-full w-full ${className}`} />;
}

const MODES: Record<Occasion, Mode> = { christmas: "snow", boxing: "confetti", both: "snow", newyear: "fireworks" };

function GreetingCard({ season, occasion, still, onClose }: { season: Season; occasion: Occasion; still: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const look = LOOKS[occasion];
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  const button = "inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold";
  return (
    // Covers the screen so the snow or fireworks play around the card; a click outside the card closes it.
    <dialog ref={ref} aria-labelledby="greeting-title" data-lenis-prevent onClose={onClose}
      onClick={(e) => { if (!(e.target as Element).closest("[data-greeting-card]")) ref.current?.close(); }}
      className="greet-dialog fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-transparent p-0">
      {!still && <Effects mode={MODES[occasion]} className="absolute inset-0" />}
      <div className="relative grid min-h-full place-items-center p-4">
        <div data-greeting-card className="greet-card relative w-full max-w-[30rem] overflow-hidden rounded-3xl text-center shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
          style={{ background: look.card, color: look.text }}>
          <SeasonalArt occasion={occasion} year={season.year} />
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close greeting"
            className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white hover:bg-black/65">
            <Icon name="close" size={18} />
          </button>
          <div className="px-6 pb-7 pt-6 sm:px-10 sm:pb-9">
            <h2 id="greeting-title" className="text-[1.9rem] leading-tight sm:text-4xl" style={{ color: look.title, fontVariantNumeric: "lining-nums" }}>{season.title}</h2>
            <p className="mt-3 leading-relaxed">{season.text}</p>
            <p className="mt-4 font-serif italic" style={{ color: look.title }}>From all of us at Optimistic Scholar</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {season.cta && <Link href={season.cta.href} onClick={() => ref.current?.close()} className={button} style={{ background: look.accent, color: look.onAccent }}>{season.cta.label}</Link>}
              <button type="button" onClick={() => ref.current?.close()} className={button}
                style={season.cta ? { border: "1px solid currentColor" } : { background: look.accent, color: look.onAccent }}>
                {season.cta ? "Close" : "Thank you, and to you"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function SeasonalGreeting() {
  const home = usePathname() === "/";
  const [season, setSeason] = useState<Season | null>(null);
  const [preview, setPreview] = useState(false);
  const [note, setNote] = useState(false);
  const [card, setCard] = useState(false);
  const [falling, setFalling] = useState(false);
  const [still, setStill] = useState(true);

  // Which day is it? (?greeting=2026-12-26 shows that day instead, so a card can be checked early.)
  useEffect(() => {
    const asked = /^(\d{4})-(\d{2})-(\d{2})$/.exec(new URLSearchParams(location.search).get("greeting") ?? "");
    const s = seasonFor(asked ? new Date(+asked[1]!, +asked[2]! - 1, +asked[3]!) : new Date());
    if (!s) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPreview(!!asked);
    setStill(reduced);
    setSeason(s);
    let once = false;
    try { once = sessionStorage.getItem("season-snow") === s.key; sessionStorage.setItem("season-snow", s.key); } catch { /* storage blocked */ }
    if ((!once || asked) && !reduced) setFalling(true);
  }, []);

  // Home page on a special day: the card, once. Anywhere else: the small note, until it is closed.
  useEffect(() => {
    if (!season) return;
    const special = !!season.occasion && home;
    const seen = !preview && !!read(special ? `season-card-${season.key}` : `season-note-${season.key}`);
    setNote(false);
    if (seen) return;
    const t = setTimeout(() => {
      if (!special) setNote(true);
      else if (!document.querySelector('[role="dialog"][aria-modal="true"]')) setCard(true);
    }, special ? 700 : 1200);
    return () => clearTimeout(t);
  }, [season, home, preview]);

  if (!season) return null;
  const occasion = season.occasion;
  const look = occasion && LOOKS[occasion];
  const closeNote = () => { setNote(false); save(`season-note-${season.key}`); };
  const closeCard = () => { setCard(false); save(`season-card-${season.key}`); };
  const openCard = () => { setNote(false); save(`season-note-${season.key}`); setCard(true); };

  return (
    <>
      {falling && !card && <Effects mode={occasion ? MODES[occasion] : "snow"} className="fixed inset-0 z-[55]" />}
      {card && occasion && <GreetingCard season={season} occasion={occasion} still={still} onClose={closeCard} />}

      {/* Special days, home page: a small button brings the card back. */}
      {look && home && !card && (
        <button type="button" onClick={openCard} style={{ background: look.card, color: look.title }}
          className="season-toast fixed bottom-5 left-4 z-[45] inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-[var(--shadow-pop)] sm:bottom-8 sm:left-8">
          <Icon name={season.icon} size={18} weight="duotone" /> {look.name}
        </button>
      )}

      {note && (
        <div role="status" aria-live="polite" style={look && { background: look.card, borderColor: look.accent }}
          className="season-toast lift-over-bar fixed bottom-5 left-4 z-[45] flex max-w-[calc(100vw-6.5rem)] items-start gap-3 rounded-2xl border border-line bg-surface/95 p-4 pr-10 shadow-[var(--shadow-pop)] backdrop-blur sm:bottom-8 sm:left-8 sm:max-w-sm">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${look ? "" : "bg-red/10 text-red"}`} style={look && { background: look.accent, color: look.onAccent }}>
            <Icon name={season.icon} size={22} weight="duotone" />
          </span>
          <div>
            <p className={`font-serif text-lg leading-tight ${look ? "" : "text-navy"}`} style={look && { color: look.title, fontVariantNumeric: "lining-nums" }}>{season.title}</p>
            {look ? (
              <button type="button" onClick={openCard} className="mt-1 py-1 text-left text-sm font-medium underline underline-offset-4" style={{ color: look.text }}>Open your card</button>
            ) : <p className="mt-1 text-sm leading-snug text-ink-2">{season.text}</p>}
          </div>
          <button type="button" onClick={closeNote} aria-label="Close greeting"
            className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full ${look ? "" : "text-ink-3 hover:bg-soft hover:text-navy"}`} style={look && { color: look.text }}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </>
  );
}
