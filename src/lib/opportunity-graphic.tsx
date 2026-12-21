import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { CSSProperties, ReactNode } from "react";
import sharp from "sharp";
import { LOGO_WHITE } from "./og-logo";
import { countryArt } from "./country-art";
import { countryPhrase } from "./collections";
import { LEVELS, label } from "./labels";
import { deadlineStatus, formatDate } from "./format";
import type { Opportunity } from "./data";

/**
 * Poster for one opportunity, drawn on the server from its details: the country's flag as waving
 * cloth, then where, what it pays and when it closes, so the picture makes sense on its own.
 *   card   1200×675   opportunity cards on the site (few words, large type)
 *   wide   1200×630   link previews (WhatsApp, Facebook, X, LinkedIn) and the top of the page
 *   square 1080×1080  Instagram / Facebook posts
 *   story  1080×1920  WhatsApp / Instagram status
 * It never says "5 days left": people keep and forward these pictures, and only a date stays true.
 */
export const GRAPHIC_SIZES = {
  card: { width: 1200, height: 675 },
  wide: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
} as const;
export type GraphicFormat = keyof typeof GRAPHIC_SIZES;

const INK = "#050f33", NAVY = "#0a1c5c", RED = "#e51b23", GOLD = "#ffc845", SOFT = "rgba(255,255,255,0.74)";
const FONT = "Archivo, ArchivoExt";

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);
const upFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Swedish Institute Scholarships 2027/28 (Fully Funded…)" → the name only; the poster shows the rest itself. */
export function shortTitle(title: string) {
  const bare = title.replace(/\s*\([^)]*\)/g, "").trim();
  const head = bare.split(/:\s/)[0]!.trim();
  return head.length >= 18 ? head : bare;
}

/** Splits "Full tuition, €1,400 a month, insurance" into benefits, without breaking numbers or brackets. */
export function benefits(amount: string) {
  const text = amount.replace(/\s*\([^)]*\)/g, "").trim();
  if (!text) return [];
  const money = /^[^\w]*(?:[A-Z]{2,3}\$?\s?)?[\d.,]+k?$/;
  const lead = /^([^:]{2,14}):\s+(.+)$/.exec(text);
  const parts = (lead ? lead[2]! : text).split(/;\s+|,\s+|\s\+\s|\splus\s|\sand\s(?=an?\s)/);
  const list = parts.some((p) => money.test(p.trim())) ? [lead ? lead[2]! : text] : parts;
  return [...(lead ? [lead[1]!] : []), ...list].map((p) => upFirst(p.replace(/^(and\s+)?(an?\s+)?/i, "").trim())).filter(Boolean);
}

/** The big line: where you would study, work or do research. */
function headline(o: Opportunity, codes: string[]): [string, string] {
  const verb = /\bprize\b/i.test(o.title) ? "Prize" : o.type === "job" ? "Work" : o.type === "fellowship" ? "Fellowship" : o.type === "grant" ? "Research grant" : o.type === "programme" ? "Programme" : "Study";
  const names = o.country.replace(/\([^)]*\)/g, "").split(",").map((s) => s.trim()).filter(Boolean);
  if (codes[0] === "world") return [o.type === "scholarship" ? "Study" : verb, "Worldwide"];
  if (codes.length > 1) return [`${verb} in`, `${codes.length} countries`];
  const place = countryPhrase(names[0] || "").replace(/^the /, "");
  if (codes[0] === "africa" && (o.type === "grant" || o.type === "programme")) return [`${verb} for`, place];
  return [`${verb} in${countryPhrase(names[0] || "") !== place ? " the" : ""}`, place];
}

const files = new Map<string, Promise<Buffer>>();
const cached = (path: string, load: () => Promise<Buffer>) => files.get(path) ?? files.set(path, load()).get(path)!;
const flagFile = (name: string) => cached(name, () => readFile(join(process.cwd(), "public/images/flags", name))
  .catch(() => readFile(join(process.cwd(), "public/images/flags", name.endsWith("-sq.jpg") ? "world-sq.jpg" : "world-wd.jpg"))));
const fontFile = (name: string) => cached(name, () => readFile(join(process.cwd(), "src/assets/fonts", name)));
/** Plain horizontal stripes: stretched to fit a shallow space, because cropping one would show another country's flag. */
const STRIPES = new Set("nl hu de ru lu at lv lt ee bg ua pl id mc am co ye ga sl th cr gm bw mu in ir eg iq sy es ar ni sv hn az gh et mm la kh uz tj ne lb".split(" "));
type Shape = "wd" | "sq" | "bn";
const flagSrc = async (code: string, shape: Shape) =>
  `data:image/jpeg;base64,${(await flagFile(`${code}-${shape === "bn" && code !== "africa" ? "wd" : shape}.jpg`)).toString("base64")}`;

async function fonts() {
  const weights = [500, 700, 900] as const;
  return (await Promise.all(weights.flatMap((weight) => (["latin", "latin-ext"] as const).map(async (set) => ({
    name: set === "latin" ? "Archivo" : "ArchivoExt", weight, style: "normal" as const,
    data: await fontFile(`archivo-${set}-${weight}-normal.woff`),
  }))))).flat();
}

const Box = ({ style, children }: { style: CSSProperties; children?: ReactNode }) => <div style={{ display: "flex", ...style }}>{children}</div>;
/* eslint-disable @next/next/no-img-element */
const Logo = ({ w }: { w: number }) => <img src={LOGO_WHITE} width={w} height={Math.round((w * 137) / 672)} alt="" />;

const Badge = ({ text, size, closed }: { text: string; size: number; closed?: boolean }) => (
  <Box style={{ alignItems: "center", background: closed ? "#fff" : GOLD, color: closed ? "#b3131a" : INK, fontWeight: 900, fontSize: size, letterSpacing: size * 0.03, padding: `${Math.round(size * 0.4)}px ${Math.round(size * 0.66)}px`, borderRadius: Math.round(size * 0.28), border: `${Math.round(size * 0.14)}px solid ${INK}` }}>{text}</Box>
);

const Tick = ({ text, size }: { text: string; size: number }) => (
  <Box style={{ alignItems: "flex-start" }}>
    <svg width={size * 1.05} height={size * 1.05} viewBox="0 0 24 24" style={{ marginRight: size * 0.5, marginTop: size * 0.1, flexShrink: 0 }}>
      <circle cx="12" cy="12" r="12" fill={GOLD} /><path d="M6.5 12.5l3.8 3.8 7.4-8" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <Box style={{ fontSize: size, lineHeight: 1.25, fontWeight: 500, flex: 1 }}>{text}</Box>
  </Box>
);

type Point = [number, number];
/** The navy panel, with a slanted white-and-red edge where it meets the flag. */
const Panel = ({ w, h, shape, edge, closed }: { w: number; h: number; shape: Point[]; edge: [Point, Point]; closed: boolean }) => {
  const d = (pts: Point[]) => `M${pts.map((p) => p.join(" ")).join("L")}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={NAVY} /><stop offset="1" stopColor={INK} /></linearGradient></defs>
      <path d={d(edge)} stroke="#fff" strokeWidth="34" fill="none" /><path d={d(edge)} stroke={closed ? "#8a93ad" : RED} strokeWidth="24" fill="none" />
      <path d={`${d(shape)}Z`} fill="url(#panel)" />
    </svg>
  );
};

/** Flag area: one flag, or a mosaic when an opportunity spans several countries. */
async function FlagArea({ codes, w, h, shape }: { codes: string[]; w: number; h: number; shape: Shape }) {
  if (codes.length === 1) return <img src={await flagSrc(codes[0]!, shape)} width={w} height={h} alt="" style={{ objectFit: shape === "bn" && STRIPES.has(codes[0]!) ? "fill" : "cover" }} />;
  const show = codes.slice(0, codes.length >= 6 ? 6 : codes.length >= 4 ? 4 : codes.length);
  const cols = show.length <= 3 ? (shape !== "sq" ? show.length : 1) : shape !== "sq" && show.length === 6 ? 3 : 2;
  const rows = Math.ceil(show.length / cols), gap = 8;
  const cw = Math.floor((w - gap * (cols - 1)) / cols), ch = Math.floor((h - gap * (rows - 1)) / rows);
  const src = await Promise.all(show.map((c) => flagSrc(c, cw / ch > 1.2 ? "wd" : "sq")));
  return <Box style={{ width: w, height: h, flexWrap: "wrap", gap, background: INK }}>{src.map((s) => <img key={s.slice(-40)} src={s} width={cw} height={ch} alt="" style={{ objectFit: "cover" }} />)}</Box>;
}

export async function opportunityGraphic(o: Opportunity, format: GraphicFormat, siteHost: string): Promise<Response> {
  const { width, height } = GRAPHIC_SIZES[format];
  const codes = countryArt(o.country);
  const closed = deadlineStatus(o.deadline) === "closed";
  const deadline = o.deadline ? formatDate(o.deadline, { day: "numeric", month: "long", year: "numeric" }) : "Open all year";
  const deadlineLabel = !o.deadline ? "APPLY" : closed ? "CLOSED ON" : "APPLY BY";
  const badge = closed ? "CLOSED" : o.funding === "fully_funded" ? "FULLY FUNDED" : o.funding === "partial" ? (o.type === "grant" ? "FUNDING" : "PART FUNDED") : o.type === "job" ? "ACADEMIC JOB" : "OPEN NOW";
  const title = shortTitle(o.title);
  const pays = benefits(o.amount);
  const level = o.level === "any" ? "All levels" : label(LEVELS, o.level);
  const [verb, place] = headline(o, codes);
  const landscape = format === "card" || format === "wide";
  /** Largest size at which the place name fits on one line (Archivo Black is about 0.66em per letter). */
  const fit = (room: number, max: number) => Math.min(max, Math.floor(room / (place.length * 0.665)));

  let body: ReactNode;
  if (landscape) {
    const card = format === "card";
    const split = card ? 600 : 690; // where the flag starts at the bottom; its edge leans right going up
    const barH = card ? 0 : 104, areaH = height - barH;
    const room = split - 64 - 20;
    body = (
      <>
        <Box style={{ position: "absolute", left: split, top: 0 }}>{await FlagArea({ codes, w: width - split, h: areaH, shape: (width - split) / areaH > 1.2 ? "wd" : "sq" })}</Box>
        <Panel w={width} h={height} closed={closed} shape={[[0, 0], [split + 100, 0], [split, areaH], [split, height], [0, height]]} edge={[[split + 100, 0], [split, areaH]]} />
        <Box style={{ position: "absolute", left: 0, top: 30, width: width - 30, justifyContent: "flex-end" }}><Badge text={badge} size={card ? 42 : 34} closed={closed} /></Box>
        <Box style={{ position: "absolute", left: 56, top: card ? 48 : 40, width: room, height: areaH - (card ? 96 : 64), flexDirection: "column", justifyContent: "space-between" }}>
          <Logo w={card ? 280 : 250} />
          <Box style={{ flexDirection: "column" }}>
            <Box style={{ fontSize: card ? 44 : 34, fontWeight: 700, color: GOLD }}>{verb}</Box>
            <Box style={{ fontSize: fit(room, card ? 104 : 96), fontWeight: 900, lineHeight: 1, letterSpacing: -2, marginTop: 2 }}>{place}</Box>
            <Box style={{ fontSize: card ? (title.length > 60 ? 36 : 42) : title.length > 60 ? 30 : 35, fontWeight: 700, lineHeight: 1.18, textWrap: "balance", marginTop: card ? 22 : 16, color: "rgba(255,255,255,0.94)" }}>{cut(title, card ? 78 : 85)}</Box>
          </Box>
          {card ? (
            <Box style={{ alignItems: "center" }}>
              <Box style={{ width: 10, height: 74, background: RED, marginRight: 20, borderRadius: 4 }} />
              <Box style={{ flexDirection: "column" }}>
                <Box style={{ fontSize: 26, fontWeight: 700, color: SOFT, letterSpacing: 2 }}>{deadlineLabel}</Box>
                <Box style={{ fontSize: 44, fontWeight: 900, lineHeight: 1.1 }}>{deadline}</Box>
              </Box>
            </Box>
          ) : (
            <Box style={{ flexDirection: "column", gap: 8 }}>{pays.slice(0, 3).map((p) => <Tick key={p} text={cut(p, pays.length <= 2 ? 75 : 46)} size={25} />)}</Box>
          )}
        </Box>
        {!card && (
          <Box style={{ position: "absolute", left: 0, bottom: 0, width, height: barH, background: closed ? "#5b6480" : RED, alignItems: "center", justifyContent: "space-between", padding: "0 56px" }}>
            <Box style={{ alignItems: "baseline" }}><Box style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2, marginRight: 18 }}>{deadlineLabel}</Box><Box style={{ fontSize: 46, fontWeight: 900 }}>{deadline}</Box></Box>
            <Box style={{ fontSize: 28, fontWeight: 700 }}>{`${level}  ·  ${siteHost}`}</Box>
          </Box>
        )}
      </>
    );
  } else {
    const story = format === "story";
    const flagH = story ? 740 : 436, lean = story ? 90 : 70, pad = 64, room = width - pad * 2;
    const barH = story ? 330 : 170;
    const perks = pays.slice(0, story ? 4 : 3);
    body = (
      <>
        <Box style={{ position: "absolute", left: 0, top: 0 }}>{await FlagArea({ codes, w: width, h: flagH, shape: story ? "wd" : "bn" })}</Box>
        <Panel w={width} h={height} closed={closed} shape={[[0, flagH], [width, flagH - lean], [width, height], [0, height]]} edge={[[0, flagH], [width, flagH - lean]]} />
        <Box style={{ position: "absolute", left: 0, top: story ? 90 : 0, background: INK, padding: story ? "30px 44px 30px 64px" : "26px 36px 26px 64px", borderBottomRightRadius: 28, borderTopRightRadius: story ? 28 : 0 }}><Logo w={story ? 380 : 300} /></Box>
        <Box style={{ position: "absolute", left: 0, top: flagH - lean - (story ? 50 : 38), width: width - 48, justifyContent: "flex-end" }}><Badge text={badge} size={story ? 54 : 42} closed={closed} /></Box>

        <Box style={{ position: "absolute", left: pad, top: flagH + (story ? 50 : 18), width: room, height: height - flagH - barH - (story ? 100 : 48), flexDirection: "column", justifyContent: "space-between" }}>
          <Box style={{ flexDirection: "column" }}>
            <Box style={{ fontSize: story ? 68 : 42, fontWeight: 700, color: GOLD, lineHeight: 1.1 }}>{verb}</Box>
            <Box style={{ fontSize: fit(room, story ? 180 : 116), fontWeight: 900, lineHeight: 1, letterSpacing: -3 }}>{place}</Box>
            <Box style={{ fontSize: story ? 60 : title.length > 62 ? 35 : 39, fontWeight: 700, lineHeight: 1.18, textWrap: "balance", marginTop: story ? 30 : 14, color: "rgba(255,255,255,0.95)" }}>{cut(title, 100)}</Box>
          </Box>
          <Box style={{ flexDirection: "column", gap: story ? 26 : 12 }}>{perks.map((p) => <Tick key={p} text={cut(p, perks.length <= 2 ? 100 : story ? 70 : 56)} size={story ? 46 : 31} />)}</Box>
        </Box>

        <Box style={{ position: "absolute", left: 0, bottom: 0, width, height: barH, background: closed ? "#5b6480" : RED, padding: story ? "44px 64px" : "0 64px", flexDirection: story ? "column" : "row", alignItems: story ? "flex-start" : "center", justifyContent: "space-between" }}>
          <Box style={{ flexDirection: "column" }}>
            <Box style={{ fontSize: story ? 38 : 28, fontWeight: 700, letterSpacing: 3 }}>{deadlineLabel}</Box>
            <Box style={{ fontSize: story ? 88 : 58, fontWeight: 900, lineHeight: 1.05, letterSpacing: -1 }}>{deadline}</Box>
          </Box>
          <Box style={story ? { width: room, justifyContent: "space-between", fontSize: 36, fontWeight: 700 } : { flexDirection: "column", alignItems: "flex-start", fontSize: 28, fontWeight: 700, gap: 6 }}>
            <Box style={{}}>{level}</Box><Box style={{}}>{siteHost}</Box>
          </Box>
        </Box>
      </>
    );
  }

  const png = await new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: `linear-gradient(150deg, ${NAVY} 0%, ${INK} 100%)`, color: "#fff", fontFamily: FONT }}>{body}</div>,
    { width, height, fonts: await fonts() },
  ).arrayBuffer();
  // JPEG: about a fifth of the PNG's size, and every chat app and phone gallery opens it.
  const out = sharp(Buffer.from(png));
  const jpg = await (format === "card" ? out.resize(960) : out).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" } });
}
