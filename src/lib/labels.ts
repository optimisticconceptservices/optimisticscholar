/** Fixed choices shared by the public site and the admin forms. */

export const OPPORTUNITY_TYPES = {
  scholarship: "Scholarship",
  fellowship: "Fellowship",
  grant: "Research grant",
  job: "Academic job",
  programme: "Programme",
} as const;

export const LEVELS = {
  any: "Any level",
  undergraduate: "Undergraduate",
  masters: "Master's",
  phd: "PhD",
  postdoc: "Postdoctoral",
  faculty: "Faculty / staff",
} as const;

export const FUNDING = {
  fully_funded: "Fully funded",
  partial: "Partially funded",
  salary: "Salaried",
  other: "Other",
} as const;

export const ARTICLE_CATEGORIES = {
  guides: "Learning",
  research: "Research",
  knowledge: "Knowledge",
} as const;

/**
 * The three article sections. They share one articles table (each article has a
 * category, like WordPress categories) but each has its own page and identity.
 */
export const ARTICLE_SECTIONS = {
  research: {
    path: "/research", category: "research", name: "Research",
    kicker: "Research & Publishing",
    title: "Research that gets funded, published and read",
    intro: "Proposals, methods, peer review and publishing — practical help for every stage of a research project.",
    topics: ["Research proposals", "Methodology", "Literature reviews", "Getting published"],
  },
  knowledge: {
    path: "/knowledge", category: "knowledge", name: "Knowledge",
    kicker: "Knowledge Hub",
    title: "Understand how higher education really works",
    intro: "Clear explainers on funding systems, universities, visas and academic life around the world.",
    topics: ["Funding systems", "Study abroad", "Academic careers", "Research policy"],
  },
  learning: {
    path: "/learning", category: "guides", name: "Learning",
    kicker: "Learning & Guides",
    title: "Step-by-step guides to winning opportunities",
    intro: "From personal statements to interviews: how to prepare strong applications for scholarships, fellowships and jobs.",
    topics: ["Personal statements", "CVs & cover letters", "Interviews", "Recommendation letters"],
  },
} as const;

export type SectionKey = keyof typeof ARTICLE_SECTIONS;

export const sectionForCategory = (category: string) =>
  Object.values(ARTICLE_SECTIONS).find((s) => s.category === category) ?? ARTICLE_SECTIONS.learning;

export const EVENT_KINDS = {
  webinar: "Webinar",
  conference: "Conference",
  workshop: "Workshop",
  info_session: "Info session",
  training: "Training / course",
} as const;

export const EVENT_MODES = {
  online: "Online",
  in_person: "In person",
  hybrid: "Hybrid",
} as const;

export const CONTACT_TOPICS = {
  general: "General question",
  partnership: "Partnership",
  submit: "Submit an opportunity",
  correction: "Report an error",
  privacy: "Privacy / data request (see, correct or delete my data)",
} as const;

export const SUBMISSION_KINDS = {
  opportunity: "A scholarship, grant, fellowship or job",
  event: "A conference, webinar or workshop",
  article: "A guest article idea",
  organisation: "Feature my university or organisation",
} as const;

export const NEWSLETTER_TOPICS = {
  scholarships: "Scholarships & fellowships",
  grants: "Research grants",
  jobs: "Academic jobs",
  guides: "Guides & research tips",
  events: "Conferences & events",
} as const;

export const label = <T extends Record<string, string>>(map: T, key: string | null | undefined) =>
  (key && (map as Record<string, string>)[key]) || key || "";
