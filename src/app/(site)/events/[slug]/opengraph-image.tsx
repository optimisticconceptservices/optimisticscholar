import { ImageResponse } from "next/og";
import { getEvent } from "@/lib/data";
import { EVENT_KINDS, EVENT_MODES, label } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";
import { partnerFor } from "@/lib/partners";
import { PARTNER_LOGOS } from "@/lib/partner-logos";
import { LOGO_WHITE } from "@/lib/og-logo";
import { imageText } from "@/lib/opportunity-graphic";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Optimistic Scholar event";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getEvent((await params).slug);
  if (!e) return ogCard({ kicker: "Optimistic Scholar", title: "Academic events" });
  const p = partnerFor(e.organiser);
  if (!p || !PARTNER_LOGOS[p.key]) {
    return ogCard({
      kicker: `${label(EVENT_KINDS, e.kind)} · ${label(EVENT_MODES, e.mode)}`, title: e.title,
      meta: [formatDateTime(e.starts_at), e.location].filter(Boolean).join("  ·  "),
    });
  }
  // Partner events are drawn in the partner's own brand.
  const c = p.colors;
  const titleSize = e.title.length > 70 ? 52 : e.title.length > 45 ? 60 : 68;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", background: c.bg, color: c.text, position: "relative" }}>
        <div style={{ position: "absolute", right: -140, bottom: -180, width: 460, height: 460, borderRadius: 9999, background: c.accent, display: "flex" }} />
        <div style={{ position: "absolute", left: -120, top: -160, width: 420, height: 420, borderRadius: 9999, background: c.panel, display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", background: "#ffffff", borderRadius: 20, padding: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={PARTNER_LOGOS[p.key]} width={104} height={104} alt="" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 24 }}>
              <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>{p.name}</div>
              <div style={{ display: "flex", alignItems: "center", marginTop: 6, fontSize: 20, color: c.highlight, letterSpacing: 2 }}><div style={{ display: "flex", width: 12, height: 12, borderRadius: 999, background: c.highlight, marginRight: 10 }} />PARTNER EVENT</div>
            </div>
          </div>
          {e.fee && <div style={{ display: "flex", fontSize: 34, fontWeight: 700, background: c.accent, borderRadius: 14, padding: "10px 22px" }}>{imageText(e.fee)}</div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 1000 }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: c.accentBright, fontWeight: 700 }}>
            {`${label(EVENT_KINDS, e.kind)} · ${label(EVENT_MODES, e.mode)}`.toUpperCase()}
          </div>
          <div style={{ display: "flex", marginTop: 16, fontSize: titleSize, lineHeight: 1.08, fontWeight: 800 }}>{imageText(e.title)}</div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 30, color: c.muted }}>Starts {formatDateTime(e.starts_at)}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 20, color: c.muted }}>
          Listed on
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_WHITE} width={190} height={39} alt="" style={{ marginLeft: 14 }} />
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
