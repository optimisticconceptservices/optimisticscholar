import { ImageResponse } from "next/og";
import { LOGO_WHITE } from "./og-logo";
import { FUNDING, LEVELS, OPPORTUNITY_TYPES, label } from "./labels";
import { daysUntil, deadlineStatus, formatDate } from "./format";
import type { Opportunity } from "./data";

/**
 * Branded graphic for one opportunity, drawn on the server from its details, so every listing gets
 * a consistent design without anyone opening a design tool.
 *   wide   1200×630   link previews (WhatsApp, Facebook, X, LinkedIn)
 *   square 1080×1080  Instagram / Facebook posts
 *   story  1080×1920  WhatsApp / Instagram status
 */
export const GRAPHIC_SIZES = {
  wide: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
} as const;
export type GraphicFormat = keyof typeof GRAPHIC_SIZES;

const NAVY_DARK = "#06133f", NAVY = "#071b67", NAVY_LIGHT = "#13348f", RED = "#e51b23";
// Traffic-light deadline colours, matching the website's badges.
const STATUS = {
  open: { text: "OPEN", bg: "#19a974", fg: "#ffffff" },
  rolling: { text: "OPEN · ROLLING", bg: "#19a974", fg: "#ffffff" },
  closing: { text: "CLOSING SOON", bg: "#f2b45c", fg: "#1b1300" },
  closed: { text: "CLOSED", bg: "#d64545", fg: "#ffffff" },
} as const;

/** The image font lacks some currency signs (e.g. ₦), so they are spelled out. */
export const imageText = (s: string) => s.replace(/₦\s?/g, "NGN ").replace(/₵\s?/g, "GHS ");

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function opportunityGraphic(o: Opportunity, format: GraphicFormat, siteHost: string) {
  const { width, height } = GRAPHIC_SIZES[format];
  const wide = format === "wide", story = format === "story";
  const s = (n: number) => Math.round(n * (wide ? 1 : story ? 1.25 : 1.1)); // type scale per format
  const status = STATUS[deadlineStatus(o.deadline)];
  const days = o.deadline ? daysUntil(o.deadline) : null;
  const deadline = o.deadline ? formatDate(o.deadline, { day: "numeric", month: "long", year: "numeric" }) : "Rolling, apply any time";
  const countdown = days === null ? "" : days < 0 ? "Deadline passed" : days === 0 ? "Closes today" : days === 1 ? "1 day left" : `${days} days left`;

  const title = cut(imageText(o.title), wide ? 95 : 120);
  const titleSize = wide ? (title.length > 70 ? 46 : title.length > 45 ? 54 : 62) : s(story ? (title.length > 80 ? 60 : title.length > 50 ? 68 : 76) : (title.length > 70 ? 50 : title.length > 45 ? 58 : 68));
  const facts = [
    ["Funding", o.amount ? cut(imageText(o.amount), wide ? 52 : 95) : label(FUNDING, o.funding)],
    ["Level", o.level === "any" ? "All levels" : label(LEVELS, o.level)],
    ["Where", cut(o.country || "Worldwide", 50)],
  ].filter(([, v]) => v).slice(0, wide ? 2 : 3) as [string, string][];
  const kicker = label(OPPORTUNITY_TYPES, o.type).toUpperCase();

  const Pill = (
    <div style={{ display: "flex", alignItems: "center", background: status.bg, color: status.fg, borderRadius: 999, padding: `${s(8)}px ${s(20)}px`, fontSize: s(22), fontWeight: 700, letterSpacing: 2 }}>
      <div style={{ width: s(12), height: s(12), borderRadius: 999, background: status.fg, marginRight: s(10), display: "flex" }} />{status.text}
    </div>
  );

  const Deadline = (
    <div style={{ display: "flex", flexDirection: "column", background: "rgba(255,255,255,0.08)", border: "2px solid rgba(255,255,255,0.16)", borderLeft: `${s(10)}px solid ${status.bg}`, borderRadius: s(18), padding: `${s(18)}px ${s(26)}px` }}>
      <div style={{ display: "flex", fontSize: s(20), letterSpacing: 3, color: "rgba(255,255,255,0.7)", fontWeight: 700 }}>DEADLINE</div>
      <div style={{ display: "flex", alignItems: "baseline", marginTop: s(6) }}>
        <div style={{ display: "flex", fontSize: s(wide ? 34 : 42), fontWeight: 700 }}>{deadline}</div>
        {countdown && <div style={{ display: "flex", marginLeft: s(16), fontSize: s(24), color: status.bg, fontWeight: 700 }}>{countdown}</div>}
      </div>
    </div>
  );

  const Facts = (
    <div style={{ display: "flex", flexDirection: wide ? "row" : "column", gap: s(wide ? 28 : 18) }}>
      {facts.map(([k, v]) => (
        <div key={k} style={wide ? { display: "flex", flexDirection: "column", alignItems: "flex-start", maxWidth: 320 } : { display: "flex", flexDirection: "row", alignItems: "flex-start" }}>
          <div style={{ display: "flex", fontSize: s(18), letterSpacing: 3, color: "#ff8a8f", fontWeight: 700, ...(wide ? {} : { width: s(150), marginTop: s(8) }) }}>{k.toUpperCase()}</div>
          <div style={{ display: "flex", fontSize: s(wide ? 22 : 30), lineHeight: 1.25, color: "rgba(255,255,255,0.92)", marginTop: wide ? 4 : 0, flex: 1 }}>{v}</div>
        </div>
      ))}
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: wide ? "52px 64px 80px" : `${s(70)}px ${s(64)}px ${s(80)}px`, background: `linear-gradient(140deg, ${NAVY_DARK} 0%, ${NAVY} 55%, ${NAVY_LIGHT} 100%)`, color: "white", position: "relative" }}>
        {/* Decorative shapes */}
        <div style={{ position: "absolute", right: -160, top: -160, width: s(520), height: s(520), borderRadius: 9999, border: "60px solid rgba(255,255,255,0.05)", display: "flex" }} />
        <div style={{ position: "absolute", left: -90, bottom: s(120), width: s(220), height: s(220), borderRadius: 9999, background: "rgba(229,27,35,0.10)", display: "flex" }} />
        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: s(14), background: RED, display: "flex" }} />

        {/* Header: logo + status */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_WHITE} width={s(wide ? 290 : 320)} height={Math.round(s(wide ? 290 : 320) * 69 / 336)} alt="" />
          {Pill}
        </div>

        {/* Title block */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: wide ? 10 : s(36) }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: s(24), letterSpacing: 4, color: "#ff8a8f", fontWeight: 700 }}>
            <div style={{ width: s(44), height: 4, background: RED, marginRight: s(16), display: "flex" }} />{kicker}{o.provider ? ` · ${cut(o.provider, wide ? 40 : 34).toUpperCase()}` : ""}
          </div>
          <div style={{ display: "flex", marginTop: s(18), fontSize: titleSize, lineHeight: 1.08, fontWeight: 700, maxWidth: wide ? 1070 : 950 }}>{title}</div>
          {story && o.summary && <div style={{ display: "flex", marginTop: s(20), fontSize: s(story ? 28 : 25), lineHeight: 1.4, color: "rgba(255,255,255,0.8)" }}>{cut(imageText(o.summary), story ? 230 : 105)}</div>}
        </div>

        {wide ? (
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 32 }}>{Facts}<div style={{ display: "flex" }}>{Deadline}</div></div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: s(30) }}>{Facts}{Deadline}</div>
        )}

        {!wide && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: s(26) }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", color: "rgba(255,255,255,0.7)", fontSize: s(20), letterSpacing: 3, fontWeight: 700 }}>FULL DETAILS & OFFICIAL LINK</div>
              <div style={{ display: "flex", fontWeight: 700, marginTop: 6 }}>{siteHost}/opportunities</div>
            </div>
            {o.verified_on && <div style={{ display: "flex", color: "rgba(255,255,255,0.7)", fontSize: s(20) }}>Verified {formatDate(o.verified_on)}</div>}
          </div>
        )}
      </div>
    ),
    { width, height, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
