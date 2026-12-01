import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { logBrokenLink, resolveLegacy } from "@/lib/redirects";

export const dynamic = "force-dynamic";

/**
 * Any address no other page handles lands here: forward it if we can (old WordPress
 * links, saved redirects, renamed pages) with a permanent redirect so search rankings
 * carry over; otherwise log it for the admin and show the 404 page.
 */
export default async function Legacy({ params }: { params: Promise<{ legacy: string[] }> }) {
  const path = `/${(await params).legacy.join("/")}`;
  const to = await resolveLegacy(path);
  if (to) permanentRedirect(to);
  const h = await headers();
  if (!/bot|crawl|spider/i.test(h.get("user-agent") || "") || /googlebot|bingbot/i.test(h.get("user-agent") || "")) {
    await logBrokenLink(path, h.get("referer") || "").catch(() => {});
  }
  notFound();
}
