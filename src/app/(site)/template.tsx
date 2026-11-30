import { PageTransition } from "@/components/Motion";
import { RevealScan } from "@/components/SiteEffects";

/** Re-mounts on every page change, so each new page glides in and its sections reveal on scroll. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <PageTransition>
      {children}
      <RevealScan />
    </PageTransition>
  );
}
