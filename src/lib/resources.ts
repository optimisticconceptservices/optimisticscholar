import { ARTICLE_CATEGORIES, EVENT_KINDS, EVENT_MODES, FUNDING, LEVELS, OPPORTUNITY_TYPES } from "./labels";

/**
 * One definition per content type. The admin list, the edit form and the
 * save action are all generated from these, so adding a field is one line.
 */
export type FieldType = "text" | "textarea" | "markdown" | "select" | "date" | "datetime" | "url" | "checkbox";

export interface Field {
  name: string; label: string; type: FieldType; required?: boolean; help?: string;
  options?: Record<string, string>; max?: number; half?: boolean;
  /** Fields in the "seo" group are shown in the Search & sharing panel of the editor. */
  group?: "seo";
}

export interface Resource {
  key: "opportunities" | "articles" | "events" | "testimonials";
  singular: string; plural: string; publicPath: string;
  listColumns: { name: string; label: string; options?: Record<string, string> }[];
  orderBy: string;
  fields: Field[];
}

const SEO_FIELDS: Field[] = [
  { name: "focus_keyword", label: "Focus keyword", type: "text", max: 80, group: "seo", help: "The main phrase people would search for, e.g. \"fully funded masters scholarships\"." },
  { name: "seo_title", label: "SEO title", type: "text", max: 70, group: "seo", help: "Shown as the blue link in Google. Leave blank to use the title. Aim for 30–60 characters." },
  { name: "seo_description", label: "Meta description", type: "textarea", max: 170, group: "seo", help: "The grey text under the link in Google. Leave blank to use the summary. Aim for 70–160 characters." },
  { name: "noindex", label: "Hide from Google (noindex) — for thin or temporary pages", type: "checkbox", group: "seo" },
];

const MD_HELP = "Formatting: ## Heading, - bullet list, 1. numbered list, **bold**, *italic*, [link text](https://…), > note, ![image description](https://…) on its own line, --- divider. Use the toolbar above the box.";

export const RESOURCES: Record<"opportunities" | "articles" | "events", Resource> = {
  opportunities: {
    key: "opportunities", singular: "opportunity", plural: "Opportunities", publicPath: "/opportunities",
    listColumns: [{ name: "type", label: "Type", options: OPPORTUNITY_TYPES }, { name: "deadline", label: "Deadline" }],
    orderBy: "updated_at DESC",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 200 },
      { name: "slug", label: "URL slug", type: "text", max: 90, help: "Leave blank to create it from the title." },
      { name: "type", label: "Type", type: "select", options: OPPORTUNITY_TYPES, required: true, half: true },
      { name: "level", label: "Study / career level", type: "select", options: LEVELS, required: true, half: true },
      { name: "provider", label: "Provider (university, funder, employer)", type: "text", max: 200, half: true },
      { name: "country", label: "Country / countries", type: "text", max: 200, half: true, help: "Separate several with commas." },
      { name: "funding", label: "Funding", type: "select", options: FUNDING, required: true, half: true },
      { name: "amount", label: "Value", type: "text", max: 200, half: true, help: "e.g. Full tuition + £1,400/month" },
      { name: "deadline", label: "Deadline", type: "date", half: true, help: "Leave blank for rolling deadlines." },
      { name: "verified_on", label: "Last verified on", type: "date", half: true },
      { name: "official_url", label: "Official page (link)", type: "url", required: true, max: 500 },
      { name: "image_url", label: "Image link (optional)", type: "url", max: 500, help: "A landscape image, at least 1200px wide (16:9 is best for Google Discover). A full https:// link, or a path on this site like /images/articles/<slug>/hero.jpg. Leave blank for the default design." },
      { name: "summary", label: "Summary (1–2 sentences, shown on cards and in Google)", type: "textarea", required: true, max: 300 },
      { name: "body", label: "Full details", type: "markdown", help: MD_HELP, max: 50_000 },
      { name: "featured", label: "Feature on the homepage", type: "checkbox" },
      { name: "published", label: "Published (visible on the site)", type: "checkbox" },
      ...SEO_FIELDS,
    ],
  },
  articles: {
    key: "articles", singular: "article", plural: "Articles", publicPath: "/articles",
    listColumns: [{ name: "category", label: "Category", options: ARTICLE_CATEGORIES }, { name: "published_on", label: "Date" }],
    orderBy: "COALESCE(published_on, created_at) DESC",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 200 },
      { name: "slug", label: "URL slug", type: "text", max: 90, help: "Leave blank to create it from the title." },
      { name: "category", label: "Category", type: "select", options: ARTICLE_CATEGORIES, required: true, half: true },
      { name: "published_on", label: "Publication date", type: "date", half: true, help: "Defaults to today when published." },
      { name: "author", label: "Author", type: "text", max: 120, half: true },
      { name: "image_url", label: "Main image (optional)", type: "url", max: 500, half: true, help: "16:9, at least 1200px wide (needed for Google Discover). A full https:// link or a path on this site, e.g. /images/articles/<slug>/hero.jpg." },
      { name: "excerpt", label: "Excerpt (1–2 sentences, shown on cards and in Google)", type: "textarea", required: true, max: 300 },
      { name: "body", label: "Article", type: "markdown", required: true, help: MD_HELP, max: 100_000 },
      { name: "featured", label: "Pin to top of the articles page", type: "checkbox" },
      { name: "published", label: "Published (visible on the site)", type: "checkbox" },
      ...SEO_FIELDS,
    ],
  },
  events: {
    key: "events", singular: "event", plural: "Events", publicPath: "/events",
    listColumns: [{ name: "kind", label: "Kind", options: EVENT_KINDS }, { name: "starts_at", label: "Starts" }],
    orderBy: "starts_at DESC",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 200 },
      { name: "slug", label: "URL slug", type: "text", max: 90, help: "Leave blank to create it from the title." },
      { name: "kind", label: "Kind", type: "select", options: EVENT_KINDS, required: true, half: true },
      { name: "mode", label: "Format", type: "select", options: EVENT_MODES, required: true, half: true },
      { name: "starts_at", label: "Starts", type: "datetime", required: true, half: true },
      { name: "ends_at", label: "Ends", type: "datetime", half: true },
      { name: "listed_until", label: "Show on site until (optional)", type: "date", half: true, help: "For courses with late enrolment: keeps it listed after it starts. Hidden from the site after this date." },
      { name: "location", label: "Location", type: "text", max: 200, half: true, help: "City and country, or leave blank if online." },
      { name: "organiser", label: "Organiser", type: "text", max: 200, half: true },
      { name: "registration_url", label: "Registration link", type: "url", max: 500, half: true },
      { name: "fee", label: "Fee", type: "text", max: 60, half: true, help: "e.g. Free, ₦100,000 or $50. Leave blank if unknown." },
      { name: "summary", label: "Summary", type: "textarea", required: true, max: 300 },
      { name: "body", label: "Details", type: "markdown", help: MD_HELP, max: 50_000 },
      { name: "published", label: "Published (visible on the site)", type: "checkbox" },
      ...SEO_FIELDS,
    ],
  },
};

export const TESTIMONIALS: Resource = {
  key: "testimonials", singular: "testimonial", plural: "Testimonials", publicPath: "",
  listColumns: [{ name: "role", label: "Role" }],
  orderBy: "sort_order, id",
  fields: [
    { name: "title", label: "Person's name", type: "text", required: true, max: 120, half: true },
    { name: "role", label: "Role and country", type: "text", max: 120, half: true, help: "e.g. Researcher, Nigeria" },
    { name: "slug", label: "Internal ID", type: "text", max: 90, help: "Leave blank to create it from the name." },
    { name: "achievement", label: "What they achieved (optional)", type: "text", max: 120, help: "Shown under their name, e.g. \"Won a fully funded master's scholarship, 2026\"." },
    { name: "quote", label: "Quote", type: "textarea", required: true, max: 400 },
    { name: "email", label: "Submitter email (private, never shown)", type: "text", max: 254, help: "Filled in when a visitor shares their story. Email them before publishing." },
    { name: "photo_url", label: "Photo link (optional)", type: "url", max: 500, help: "Square photo URL (https://…). Initials are shown if blank." },
    { name: "published", label: "Show on the homepage (only with the person's permission)", type: "checkbox" },
  ],
};

export function getResource(key: string): Resource | null {
  if (key === "testimonials") return TESTIMONIALS;
  return key in RESOURCES ? RESOURCES[key as keyof typeof RESOURCES] : null;
}
