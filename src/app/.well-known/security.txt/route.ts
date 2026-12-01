import { SITE_URL } from "@/lib/format";

/** security.txt (RFC 9116): how to report a security problem with this website. */
export function GET() {
  const expires = new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10) + "T00:00:00.000Z";
  const email = (process.env.NEXT_PUBLIC_SECURITY_EMAIL || process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "").trim();
  const body = [
    ...(email ? [`Contact: mailto:${email}`] : []),
    `Contact: ${SITE_URL}/contact?topic=general`,
    `Expires: ${expires}`,
    "Preferred-Languages: en",
    `Canonical: ${SITE_URL}/.well-known/security.txt`,
    `Policy: ${SITE_URL}/privacy`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
