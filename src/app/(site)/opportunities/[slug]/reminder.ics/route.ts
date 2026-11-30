import { getOpportunity } from "@/lib/data";
import { deadlineCalItem } from "@/lib/cal-items";
import { icsResponse } from "@/lib/calendar";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const o = await getOpportunity((await params).slug);
  if (!o?.deadline) return new Response("Not found", { status: 404 });
  return icsResponse(deadlineCalItem(o), `${o.slug}-deadline`);
}
