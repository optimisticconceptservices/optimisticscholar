/**
 * Google AdSense settings. Everything ad-related stays off until
 * NEXT_PUBLIC_ADSENSE_CLIENT (e.g. "ca-pub-1234567890123456") is set.
 */
export const ADSENSE_CLIENT = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "").trim();
export const ADS_ENABLED = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT);

/** Optional manual ad units (create them in AdSense → Ads → By ad unit). Auto ads work without these. */
export const AD_SLOTS = {
  inArticle: process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE || "",
  list: process.env.NEXT_PUBLIC_ADSENSE_SLOT_LIST || "",
  sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || "",
};
