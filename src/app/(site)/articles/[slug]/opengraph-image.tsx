import { ImageResponse } from "next/og";
import { getArticle } from "@/lib/data";
import { ARTICLE_CATEGORIES, label } from "@/lib/labels";
import { formatDate, readingMinutes, SITE_URL } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";
import { LOGO_WHITE } from "@/lib/og-logo";
import { imageText } from "@/lib/opportunity-graphic";
import { authorFor } from "@/lib/authors";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Optimistic Scholar article";

/** Loads the article's own photo as a data URI (JPEG/PNG only), or null if it can't be fetched. */
async function photo(url: string): Promise<string | null> {
  if (!url || !/\.(jpe?g|png)(\?|$)/i.test(url)) return null;
  try {
    const abs = url.startsWith("http") ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
    const res = await fetch(abs, { signal: AbortSignal.timeout(6000) });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !/image\/(jpeg|png)/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4_000_000) return null;
    return `data:${type.split(";")[0]};base64,${buf.toString("base64")}`;
  } catch { return null; }
}

/**
 * 1200×630 article image: the article's photo full-bleed with the title over it, so it works as a
 * large Google Discover / social preview. Falls back to the branded text card.
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getArticle((await params).slug);
  if (!a) return ogCard({ kicker: "Optimistic Scholar", title: "Guides & Research" });
  const kicker = label(ARTICLE_CATEGORIES, a.category);
  const by = authorFor(a.author).name;
  const meta = [by, a.published_on && formatDate(a.published_on), `${readingMinutes(a.body)} min read`].filter(Boolean).join("  ·  ");
  const img = await photo(a.image_url);
  if (!img) return ogCard({ kicker, title: imageText(a.title), meta });

  const title = imageText(a.title);
  const fs = title.length > 90 ? 46 : title.length > 55 ? 54 : 62;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#06133f", color: "white" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, objectFit: "cover" }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex", background: "rgba(6,19,63,0.30)" }} />
        <div style={{ position: "absolute", left: 0, top: 230, width: 1200, height: 110, display: "flex", backgroundImage: "linear-gradient(to bottom, rgba(6,19,63,0), rgba(6,19,63,0.95))" }} />
        <div style={{ position: "absolute", left: 0, top: 340, width: 1200, height: 290, display: "flex", background: "rgba(6,19,63,0.95)" }} />
        <div style={{ position: "absolute", left: 0, bottom: 0, width: 1200, height: 12, background: "#e51b23", display: "flex" }} />
        <div style={{ position: "absolute", left: 40, top: 32, display: "flex", background: "rgba(6,19,63,0.88)", borderRadius: 14, padding: "12px 18px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_WHITE} width={260} height={53} alt="" />
        </div>
        <div style={{ position: "absolute", left: 56, right: 56, bottom: 50, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, textTransform: "uppercase", fontWeight: 700, background: "#e51b23", borderRadius: 8, padding: "6px 14px" }}>{kicker}</div>
          </div>
          <div style={{ marginTop: 18, fontSize: fs, lineHeight: 1.08, fontWeight: 700, display: "flex" }}>{title}</div>
          <div style={{ marginTop: 18, fontSize: 24, color: "rgba(255,255,255,0.85)", display: "flex" }}>{imageText(meta)}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
