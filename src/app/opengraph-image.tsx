import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Optimistic Scholar — verified scholarships, research and academic opportunities";

export default function Image() {
  return ogCard({ kicker: "Global academic platform", title: "Advancing Knowledge. Connecting Opportunity.", meta: "Verified scholarships, fellowships, grants, guides and events" });
}
