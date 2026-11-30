import { getOpportunity } from "@/lib/data";
import { OPPORTUNITY_TYPES, label } from "@/lib/labels";
import { formatDate } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Optimistic Scholar opportunity";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const o = await getOpportunity((await params).slug);
  if (!o) return ogCard({ kicker: "Optimistic Scholar", title: "Verified opportunities" });
  return ogCard({
    kicker: `${label(OPPORTUNITY_TYPES, o.type)}${o.country ? ` · ${o.country}` : ""}`, title: o.title,
    meta: [o.provider, o.deadline ? `Deadline: ${formatDate(o.deadline)}` : "Rolling deadline"].filter(Boolean).join("  ·  "),
  });
}
