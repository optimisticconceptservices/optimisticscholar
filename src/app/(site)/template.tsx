import { ViewTransition } from "react";
import { RevealScan } from "@/components/SiteEffects";

/**
 * Re-mounts on every page change. The browser's native View Transitions animate
 * the old page out and the new one in (see "Page transitions" in globals.css);
 * the header and footer stay still. Browsers without support simply swap pages.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>
        {children}
        <RevealScan />
      </div>
    </ViewTransition>
  );
}
