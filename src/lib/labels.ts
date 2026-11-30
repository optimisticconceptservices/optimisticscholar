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
  guides: "Guides",
  research: "Research",
  knowledge: "Knowledge",
} as const;

export const EVENT_KINDS = {
  webinar: "Webinar",
  conference: "Conference",
  workshop: "Workshop",
  info_session: "Info session",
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
