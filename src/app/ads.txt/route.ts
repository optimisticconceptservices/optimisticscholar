import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/ads";

/** ads.txt tells ad buyers which sellers may sell ads on this site (required by AdSense). */
export function GET() {
  const body = ADS_ENABLED
    ? `google.com, ${ADSENSE_CLIENT.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`
    : "# Ads are not enabled on this site yet.\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
