import { getOpportunity } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";
import { opportunityGraphic } from "@/lib/opportunity-graphic";

export const revalidate = 3600;
export const size = OG_SIZE;
export const contentType = "image/jpeg";
export const alt = "Optimistic Scholar opportunity";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const o = await getOpportunity((await params).slug);
  if (!o) return ogCard({ kicker: "Optimistic Scholar", title: "Verified opportunities" }) as Promise<Response>;
  return opportunityGraphic(o, "wide", new URL(SITE_URL).host);
}
