import { indexNowKey } from "@/lib/indexnow";

/** IndexNow key file (see src/lib/indexnow.ts). */
export function GET() {
  const key = indexNowKey();
  return key ? new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8" } }) : new Response("Not found", { status: 404 });
}
