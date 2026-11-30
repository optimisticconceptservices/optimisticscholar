import { getEvent } from "@/lib/data";
import { eventCalItem } from "@/lib/cal-items";
import { icsResponse } from "@/lib/calendar";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const ev = await getEvent((await params).slug);
  if (!ev) return new Response("Not found", { status: 404 });
  return icsResponse(eventCalItem(ev), ev.slug);
}
