import Script from "next/script";
import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/ads";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SiteEffects } from "@/components/SiteEffects";
import { MotionProvider } from "@/components/Motion";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <SiteEffects />
      {/* AdSense (Auto ads + manual units) — public pages only, never the admin. Google's consent message for EEA/UK visitors loads through this too. */}
      {ADS_ENABLED && (
        <Script id="adsense" async strategy="afterInteractive" crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`} />
      )}
    </MotionProvider>
  );
}
