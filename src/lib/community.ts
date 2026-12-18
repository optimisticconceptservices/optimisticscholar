import type { IconName } from "@/components/Icon";

/**
 * Optional community channels, shown as "join" buttons wherever people are invited
 * to join (home page, pop-up, newsletter page, footer). Set the links in the
 * environment (Vercel → Settings → Environment Variables); unset ones are hidden.
 */
type Channel = { name: string; icon: IconName; href: string };

/** The Optimistic Scholar WhatsApp group: free scholarship and opportunity updates. */
export const WHATSAPP_GROUP = process.env.NEXT_PUBLIC_COMMUNITY_WHATSAPP_URL || "https://chat.whatsapp.com/D4Sxst5zokHGpl9givTAaN";

// Defaults are Optimistic Concept Services' public pages (from optimisticservice.nl); env vars override.
const ALL_CHANNELS: Channel[] = [
  { name: "WhatsApp group", icon: "whatsapp", href: WHATSAPP_GROUP },
  { name: "Telegram", icon: "telegram", href: process.env.NEXT_PUBLIC_COMMUNITY_TELEGRAM_URL || "" },
  { name: "LinkedIn", icon: "linkedin", href: process.env.NEXT_PUBLIC_COMMUNITY_LINKEDIN_URL || "https://www.linkedin.com/company/optimistic-concept-services/" },
  { name: "Facebook", icon: "facebook", href: process.env.NEXT_PUBLIC_COMMUNITY_FACEBOOK_URL || "https://www.facebook.com/OptimisticService" },
  { name: "X", icon: "x", href: process.env.NEXT_PUBLIC_COMMUNITY_X_URL || "https://x.com/OptimisticPoint" },
];

export const COMMUNITY_CHANNELS = ALL_CHANNELS.filter((c) => /^https:\/\//.test(c.href));

/** What members get — used in the community section, pop-up and newsletter page. */
export const MEMBER_BENEFITS = [
  "New verified scholarships and grants, before deadlines get close",
  "Practical guides on applications, research and publishing",
  "Invitations to webinars and academic events",
] as const;

/** Where a sign-up came from (stored with the subscriber, for consent records). */
export const SIGNUP_SOURCES = ["home", "popup", "footer", "newsletter-page", "article", "listing", "reopen"] as const;

/** Bump when the consent wording below changes, so each subscriber's record shows what they agreed to. */
export const CONSENT_VERSION = "newsletter-2026-11";
export const CONSENT_TEXT = "By joining, you agree to receive emails from Optimistic Scholar and to our privacy policy. Unsubscribe any time.";

/** Consent wording version for "email me when it reopens" alerts. */
export const REOPEN_CONSENT_VERSION = "reopen-alert-2026-12";
