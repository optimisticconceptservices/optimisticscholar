import { getEvent } from "@/lib/data";
import { EVENT_KINDS, EVENT_MODES, label } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Optimistic Scholar event";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getEvent((await params).slug);
  if (!e) return ogCard({ kicker: "Optimistic Scholar", title: "Academic events" });
  return ogCard({
    kicker: `${label(EVENT_KINDS, e.kind)} · ${label(EVENT_MODES, e.mode)}`, title: e.title,
    meta: [formatDateTime(e.starts_at), e.location].filter(Boolean).join("  ·  "),
  });
}
