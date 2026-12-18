/**
 * Partner organisations whose events and courses appear on Optimistic Scholar.
 * An event whose organiser matches a partner is shown in that partner's own brand
 * (logo, colours, fonts) and clearly labelled as a partner event.
 */
export interface PartnerBrand {
  key: string;
  name: string;             // as written in running text
  url: string;
  logo: string;             // in /public
  tagline: string;
  /** WhatsApp number in international format, digits only (for wa.me links). */
  whatsapp?: string;
  matches: RegExp;          // matched against an event's organiser
  colors: { bg: string; panel: string; line: string; accent: string; accentBright: string; highlight: string; text: string; muted: string };
  /** CSS font stacks; the site already loads its own fonts, so these fall back gracefully. */
  fonts: { body: string; mono: string };
}

export const PARTNERS: PartnerBrand[] = [
  {
    key: "elitechub",
    name: "Elitech Hub",
    url: "https://elitechub.com/",
    logo: "/partners/elitechub.png",
    tagline: "Practical cybersecurity training for Nigerians starting or growing a security career.",
    whatsapp: "2347081968062",
    matches: /elite?ch\s*hub/i,
    // From elitechub.com's own stylesheet.
    colors: { bg: "#0a0c10", panel: "#111317", line: "#ffffff1a", accent: "#c3151c", accentBright: "#ef4444", highlight: "#00ff41", text: "#f8fafc", muted: "#94a3b8" },
    fonts: { body: "Inter, system-ui, -apple-system, sans-serif", mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace" },
  },
];

/** wa.me link that opens a chat with the partner, with a message about the event already typed. */
export const partnerWhatsApp = (p: PartnerBrand, eventTitle: string) =>
  p.whatsapp ? `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(`Hello ${p.name}, I saw "${eventTitle}" on Optimistic Scholar and I'd like to know more.`)}` : "";

export const partnerFor = (organiser: string | null | undefined) =>
  organiser ? PARTNERS.find((p) => p.matches.test(organiser)) : undefined;
