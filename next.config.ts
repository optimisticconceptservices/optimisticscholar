import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** The site's public host (from NEXT_PUBLIC_SITE_URL); other hosts get "noindex". */
const CANONICAL_HOST = (() => {
  try { const h = new URL(process.env.NEXT_PUBLIC_SITE_URL || "").host; return h && !/localhost|127\.0\.0\.1/.test(h) ? h : ""; } catch { return ""; }
})();

// Google AdSense (and its consent banner) need a few Google domains, but only once ads are switched on.
const ads = /^ca-pub-\d{10,20}$/.test((process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "").trim());
const AD_HOSTS = ads
  ? " https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.gstatic.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com https://www.googletagservices.com"
  : "";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${AD_HOSTS}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  `connect-src 'self'${AD_HOSTS}`,
  `frame-src 'self'${AD_HOSTS}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["postgres", "@electric-sql/pglite", "sharp"],
  // The opportunity posters read their flags and fonts from disk, so ship those files with them.
  outputFileTracingIncludes: Object.fromEntries(["/opportunities/*/graphic/*", "/opportunities/*/opengraph-image*"].map((route) => [route, ["./public/images/flags/*.jpg", "./src/assets/fonts/*.woff"]])),
  // Pages that were published twice or merged: the removed address leads to the one we kept.
  async redirects() {
    return [
      ["opportunities", "gates-cambridge-scholarship-january-2027", "gates-cambridge-scholarship-2027-2028"],
      ["articles", "scholarship-documents-2024", "scholarship-application-documents"],
      ["articles", "must-have-documents-for-scholarship-applications-in-2025", "scholarship-application-documents"],
      ["articles", "mtn-foundation-boosts-scholarship-funding-for-2024", "mtn-foundation-scholarship"],
    ].flatMap(([type, from, to]) => [
      { source: `/${type}/${from}`, destination: `/${type}/${to}`, permanent: true },
      { source: `/${type}/${from}.md`, destination: `/${type}/${to}.md`, permanent: true },
    ]);
  },
  // Clean Markdown versions of pages for AI assistants: /articles/<slug>.md → /md/articles/<slug>
  async rewrites() {
    return ["articles", "opportunities", "events"].map((type) => ({
      source: `/${type}/:slug([^/.]+)\.md`,
      destination: `/md/${type}/:slug`,
    }));
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Browsers remember to always use HTTPS (only sent in production, where the site has a certificate).
          ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
          // "allow-popups" so ad clicks and share windows open normally.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // Vercel also serves each deployment at its own *.vercel.app address; keep those copies out of Google.
      ...(CANONICAL_HOST ? [{ source: "/:path*", missing: [{ type: "host" as const, value: CANONICAL_HOST }], headers: [{ key: "X-Robots-Tag", value: "noindex" }] }] : []),
    ];
  },
};

export default config;
