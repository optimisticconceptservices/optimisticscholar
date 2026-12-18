import { run } from "@/lib/db";
import { verifyUnsubscribe } from "@/lib/email";

/**
 * One-click unsubscribe (RFC 8058). Gmail, Yahoo and other inboxes POST here (the List-Unsubscribe
 * header) when someone presses their built-in "Unsubscribe" button. A plain visit (GET) is sent to the
 * confirmation page instead, so link scanners never unsubscribe anyone.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const email = verifyUnsubscribe(url.searchParams.get("e"), url.searchParams.get("t"));
  if (!email) return new Response("Invalid link", { status: 400 });
  await run("DELETE FROM subscribers WHERE email = ?", [email]);
  return new Response("Unsubscribed", { status: 200 });
}

export function GET(req: Request) {
  const url = new URL(req.url);
  return Response.redirect(new URL(`/unsubscribe${url.search}`, url.origin), 303);
}
