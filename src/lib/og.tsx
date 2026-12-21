import { ImageResponse } from "next/og";
import { LOGO_WHITE } from "./og-logo";

/** Branded 1200×630 preview card shown when a link is shared on social media and chat apps. */
export const OG_SIZE = { width: 1200, height: 630 };

/** The default image font lacks some currency signs (e.g. ₦), so they are spelled out. */
export const imageText = (s: string) => s.replace(/₦\s?/g, "NGN ").replace(/₵\s?/g, "GHS ");

export async function ogCard({ kicker, title, meta }: { kicker: string; title: string; meta?: string }) {
  const size = title.length > 90 ? 52 : title.length > 55 ? 62 : 72;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(135deg, #06133f 0%, #071b67 55%, #13348f 100%)", color: "white", position: "relative" }}>
        <div style={{ position: "absolute", right: -120, top: -120, width: 420, height: 420, borderRadius: 9999, background: "rgba(255,255,255,0.06)", display: "flex" }} />
        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 14, background: "#e51b23", display: "flex" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_WHITE} width={336} height={69} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 26, letterSpacing: 4, textTransform: "uppercase", color: "#ff8a8f", fontWeight: 700 }}>
            <div style={{ width: 48, height: 4, background: "#e51b23", marginRight: 18, display: "flex" }} />{kicker}
          </div>
          <div style={{ marginTop: 22, fontSize: size, lineHeight: 1.08, fontWeight: 700, maxWidth: 1040, display: "flex" }}>{title}</div>
          {meta && <div style={{ marginTop: 26, fontSize: 28, color: "rgba(255,255,255,0.78)", display: "flex" }}>{meta}</div>}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
