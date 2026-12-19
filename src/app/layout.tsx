import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/format";
import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/ads";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Verified Scholarships, Research & Academic Opportunities`, template: `%s | ${SITE_NAME}` },
  description: "Verified scholarships, fellowships, research grants, academic jobs, guides and events for students and researchers worldwide.",
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  // Large image previews and full-length snippets in Google Search, Discover and News.
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  // Search Console / Bing Webmaster ownership checks (set the codes in the environment).
  verification: {
    // Google Search Console ownership (public value, safe to commit). An env var can override it.
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "3_KB3GvBgarj7d2JKPcmpYdiAJSy3ESfjbGb2Zkz-XE",
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } } : {}),
  },
  // Lets AdSense verify site ownership.
  ...(ADS_ENABLED ? { other: { "google-adsense-account": ADSENSE_CLIENT } } : {}),
  alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: `${SITE_NAME} — latest` }] } },
};

export const viewport: Viewport = { themeColor: "#0b1328", colorScheme: "dark light", width: "device-width", initialScale: 1 };

/** Runs before the page paints: marks JS as on, and applies the theme so there is no flash. */
// Dark is the site's default look; a visitor who switches to light keeps light (remembered on their device).
const THEME_SCRIPT = `(function(){var d=document.documentElement;d.classList.add("js");var t=null;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light")d.classList.add("dark")})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" data-scroll-behavior="smooth" className={`${inter.variable} ${playfair.variable}`} suppressHydrationWarning>
      <head>
        {/* Lets the CSS hide not-yet-revealed sections only when JavaScript is running. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
