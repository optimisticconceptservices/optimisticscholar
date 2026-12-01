import { slugify } from "./format";

/**
 * Keyword landing pages ("collections") for search engines and people:
 *   /scholarships, /fellowships, /research-grants, /academic-jobs, /programmes
 * each with one optional facet:
 *   /<type>/<level>           e.g. /scholarships/masters
 *   /<type>/fully-funded
 *   /<type>/in-<country>      e.g. /scholarships/in-united-kingdom
 */
export const COLLECTIONS = {
  scholarships: {
    type: "scholarship", path: "/scholarships", plural: "Scholarships", singular: "scholarship",
    intro: "Verified scholarships for undergraduate, master's and PhD study, from universities, governments and foundations. Each listing links to its official page and shows when we last checked it.",
    advice: "Most scholarships ask for a personal statement, academic transcripts and references, and many close 6–12 months before the course starts. Start early, read the eligibility rules on the official page, and tailor every application.",
  },
  fellowships: {
    type: "fellowship", path: "/fellowships", plural: "Fellowships", singular: "fellowship",
    intro: "Research, leadership and professional fellowships for graduates, early-career researchers and academics, checked against their official sources.",
    advice: "Fellowship applications usually centre on a clear proposal and evidence of impact. Match your plans closely to the funder's stated aims and ask referees early.",
  },
  "research-grants": {
    type: "grant", path: "/research-grants", plural: "Research grants", singular: "research grant",
    intro: "Funding for research projects, travel, equipment and conferences, from research councils, foundations and universities.",
    advice: "Grant reviewers look for a clear question, a realistic plan and budget, and why you are the right team. Check eligibility, cost rules and internal deadlines at your institution.",
  },
  "academic-jobs": {
    type: "job", path: "/academic-jobs", plural: "Academic jobs", singular: "academic job",
    intro: "Lecturer, researcher, postdoctoral and faculty positions at universities and research institutes worldwide.",
    advice: "Academic job applications usually need a CV, cover letter and research and teaching statements. Address every criterion in the job description explicitly.",
  },
  programmes: {
    type: "programme", path: "/programmes", plural: "Programmes", singular: "programme",
    intro: "Summer schools, exchange programmes, training schemes and other structured academic programmes, many with funding attached.",
    advice: "Programmes often fill up quickly and some are first-come, first-served. Check the selection process and any participation fees on the official page.",
  },
} as const;

export type CollectionKey = keyof typeof COLLECTIONS;
export type Collection = (typeof COLLECTIONS)[CollectionKey];

export const LEVEL_FACETS = {
  undergraduate: { level: "undergraduate", label: "Undergraduate" },
  masters: { level: "masters", label: "Master's" },
  phd: { level: "phd", label: "PhD" },
  postdoctoral: { level: "postdoc", label: "Postdoctoral" },
} as const;

export const collectionForType = (type: string) =>
  (Object.entries(COLLECTIONS) as [CollectionKey, Collection][]).find(([, c]) => c.type === type);

/** "United Kingdom" → "the United Kingdom", for natural titles like "Scholarships in the United Kingdom". */
export function countryPhrase(country: string) {
  return /^(united|netherlands|philippines|gambia|bahamas|czech republic|dominican republic|central african|democratic republic|republic of)/i.test(country) ? `the ${country}` : country;
}

export const countrySlug = (country: string) => slugify(country);

/** Academic-year label for titles, e.g. "2026–2027" (rolls over in September). */
export function cycleLabel(now = new Date()) {
  const y = now.getUTCFullYear();
  return now.getUTCMonth() >= 8 ? `${y + 1}–${y + 2}` : `${y}–${y + 1}`;
}

export type Facet =
  | { kind: "none" }
  | { kind: "level"; slug: string; level: string; label: string }
  | { kind: "funded"; slug: "fully-funded" }
  | { kind: "country"; slug: string; country: string };

/** Turns the URL segment into a facet. Country facets need the list of countries in use. */
export function parseFacet(segment: string | undefined, countries: string[]): Facet | null {
  if (!segment) return { kind: "none" };
  if (segment in LEVEL_FACETS) {
    const f = LEVEL_FACETS[segment as keyof typeof LEVEL_FACETS];
    return { kind: "level", slug: segment, level: f.level, label: f.label };
  }
  if (segment === "fully-funded") return { kind: "funded", slug: "fully-funded" };
  if (segment.startsWith("in-")) {
    const country = countries.find((c) => countrySlug(c) === segment.slice(3));
    if (country) return { kind: "country", slug: segment, country };
  }
  return null;
}

/** Heading and page title for a collection + facet. */
export function collectionTitles(c: Collection, f: Facet) {
  const base = c.plural;
  const h1 =
    f.kind === "level" ? `${f.label} ${base.toLowerCase()}` :
    f.kind === "funded" ? `Fully funded ${base.toLowerCase()}` :
    f.kind === "country" ? `${base} in ${countryPhrase(f.country)}` : base;
  const cap = h1.charAt(0).toUpperCase() + h1.slice(1);
  return { h1: cap, title: `${cap} ${cycleLabel()}: Verified & Open Now` };
}
