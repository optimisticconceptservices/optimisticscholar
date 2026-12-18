import type { IconName } from "@/components/Icon";

/**
 * The Optimistic Concept Services family. Everything that links to a sister site
 * reads from here, so when a service moves to its own new website, change its `url`
 * once and every link on the site follows.
 *
 * SEO: these are normal, relevant links between related organisations on the
 * "Our family" page and in context. The single site-wide footer mention is nofollow
 * (site-wide links between sister sites can look like a link network to Google).
 */
export type Group = "academic" | "services" | "family";

export interface SisterSite {
  key: string;
  name: string;
  short?: string;
  url: string;
  description: string;
  group: Group;
  icon: IconName;
  cta: string;
}

export const PARENT = {
  name: "Optimistic Concept Services",
  short: "OCS",
  url: "https://optimisticservice.nl/",
  description: "Professional development, academic support, media production, publishing and culinary experiences, based in Enschede (Netherlands) and Ibadan (Nigeria).",
};

/** Public contact details, as published on optimisticservice.nl and the original optimisticscholar.com. */
export const CONTACT = {
  email: "info@optimisticservice.nl",
  /** Support line, also on WhatsApp. */
  support: { display: "+234 802 359 4427", tel: "+2348023594427", whatsapp: "https://wa.me/2348023594427" },
  phones: [
    { display: "+234 806 040 0817", tel: "+2348060400817", region: "Nigeria" },
    { display: "+31 6 39456751", tel: "+31639456751", region: "Netherlands" },
    { display: "+31 6 12988455", tel: "+31612988455", region: "Netherlands" },
  ],
  offices: [
    { city: "Ibadan", country: "Nigeria", countryCode: "NG", street: "Suite 20, Omorilewa Shopping Complex, Abatakan, Ojoo", locality: "Ibadan", region: "Oyo" },
    { city: "Enschede", country: "Netherlands", countryCode: "NL", street: "Winkelcentrum Deppenbroek", locality: "Enschede", region: "Overijssel" },
  ],
};

export const IJCRIC = {
  name: "Interdisciplinary Journal of Contemporary Research in Information and Communication",
  short: "IJCRIC",
  journalUrl: "https://ijcric.org/index.php/ijcric/about",
  infoUrl: "https://optimisticservice.nl/services/ijcric/",
  partner: "Lead City University, Ibadan",
  schedule: "three times a year: April, August and December",
  areas: "library and information science, journalism, media studies and related fields",
};

export const SISTER_SITES: SisterSite[] = [
  {
    key: "ijcric", name: "IJCRIC journal", short: "IJCRIC", group: "academic", icon: "book", url: IJCRIC.journalUrl, cta: "Submit or read papers",
    description: `A peer-reviewed journal published by Optimistic Concept Publishers with ${IJCRIC.partner}. It publishes research papers, case studies, literature and book reviews in ${IJCRIC.areas}, ${IJCRIC.schedule}.`,
  },
  {
    key: "ocr", name: "Optimistic Concept Researchers", short: "OCR", group: "academic", icon: "microscope", url: "https://optimisticservice.nl/services/ocr/", cta: "Explore research support",
    description: "Research support from the Optimistic Concept Services family, for researchers and academics.",
  },
  {
    key: "oca", name: "Optimistic Concept Academy", short: "OCA", group: "academic", icon: "cap", url: "https://optimisticservice.nl/services/oca/", cta: "See the Academy",
    description: "Training and professional development from the Optimistic Concept Services family.",
  },
  {
    key: "ocm", name: "Optimistic Concept Media", short: "OCM", group: "services", icon: "megaphone", url: "https://optimisticservice.nl/services/ocm/", cta: "Visit OCM",
    description: "Media production from the Optimistic Concept Services family.",
  },
  {
    key: "ocstti", name: "OCS Travel & Tours International", short: "OCSTTI", group: "services", icon: "globe", url: "https://optimisticservice.nl/services/ocstti/", cta: "Visit OCS Travel & Tours",
    description: "Travel and tours from the Optimistic Concept Services family — useful when an opportunity takes you abroad.",
  },
  {
    key: "mamadd", name: "Mama DD's African Kitchen", group: "family", icon: "users", url: "https://mamadd.com/", cta: "Visit Mama DD's",
    description: "Home-cooked African dishes and cooking classes in Enschede, the Netherlands, for pickup and local delivery.",
  },
  {
    key: "ptim", name: "PTIM — Practical Theology in Motion", short: "PTIM", group: "family", icon: "idea", url: "https://ptm.optimisticscholar.com/", cta: "Read PTIM",
    description: "An e-portfolio of reflections on practical theology by Dr. Ayodele John Alonge: methods, belief, vocational discernment and spiritual practices.",
  },
];

export const GROUP_TITLES: Record<Group, { title: string; intro: string }> = {
  academic: { title: "For researchers and academics", intro: "Publishing, research support and training that sit naturally beside the opportunities on this site." },
  services: { title: "Media and travel", intro: "Practical services from across the Optimistic Concept family." },
  family: { title: "Also in the family", intro: "Other projects from the people behind Optimistic Scholar." },
};

/** Adds referral tags so sister sites can see the visits Optimistic Scholar sends them. */
export function withUtm(url: string, placement: string) {
  try {
    const u = new URL(url);
    u.searchParams.set("utm_source", "optimisticscholar");
    u.searchParams.set("utm_medium", "referral");
    u.searchParams.set("utm_campaign", "ocs_network");
    u.searchParams.set("utm_content", placement);
    return u.toString();
  } catch { return url; }
}
