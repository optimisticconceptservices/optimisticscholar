import "server-only";
import { latestArticles, listOpportunities, upcomingEvents, type Article, type EventItem, type Opportunity } from "./data";
import { ARTICLE_CATEGORIES, ARTICLE_SECTIONS, EVENT_KINDS, EVENT_MODES, FUNDING, LEVELS, OPPORTUNITY_TYPES, label } from "./labels";
import { deadlineText, formatDate, formatDateTime, readingMinutes, SITE_NAME, SITE_URL } from "./format";

/**
 * Knowledge files for AI assistants and answer engines (the llms.txt convention,
 * https://llmstxt.org), built live from published content:
 *   /llms.txt        index: what the site is, FAQ, how to cite, and a link to every page
 *   /llms-full.txt   all published content in one file
 *   <any page>.md    one article / opportunity / event as clean Markdown
 * Items hidden from search engines in the admin (noindex) are left out.
 */

const ABOUT = `${SITE_NAME} (${SITE_URL}) is a global academic platform run by Optimistic Concept Services. It helps students, researchers, academics and institutions find verified opportunities (scholarships, fellowships, research grants, academic jobs and programmes) and publishes practical articles in three sections: Research (proposals, methods, publishing), Knowledge (how higher education and funding work) and Learning (step-by-step application guides). It also lists academic conferences, webinars and workshops.`;

const FAQ = `## Frequently asked questions

**Is Optimistic Scholar free?**
Yes. Reading listings, signing up for the newsletter and submitting opportunities are all free. The site never charges applicants and does not list services that do.

**How are opportunities verified?**
Each listing links to its official source (the university, funder or employer) and shows the date it was last checked against that source. Details can change, so applicants should always confirm on the official page. Errors can be reported at ${SITE_URL}/contact?topic=correction.

**How can I apply for an opportunity?**
Applications are made on the provider's official website, linked from each listing ("Apply on official site"). Optimistic Scholar does not process applications.

**How do I suggest an opportunity, event or guest article?**
Use ${SITE_URL}/submit. Suggestions are verified before publication.

**How do I get new opportunities by email?**
Join the free newsletter at ${SITE_URL}/newsletter and choose topics (scholarships, grants, jobs, guides, events).

**Who runs the site and how is personal data handled?**
Optimistic Concept Services. See ${SITE_URL}/about, ${SITE_URL}/privacy and ${SITE_URL}/disclaimer.`;

const CITE = `## How to cite or link
Cite as: "<page title>", ${SITE_NAME}, <page URL>. Link to the page URL (not the .md version) when referring people to the site. For any opportunity, also point people to its official page and remind them to check the current deadline there.`;

const live = <T extends { noindex: number }>(items: T[]) => items.filter((i) => !i.noindex);
const today = () => formatDate(new Date().toISOString().slice(0, 10));

// ── Per-item Markdown (also served at <page>.md) ─────────────────────────────
export function opportunityMd(o: Opportunity) {
  return `# ${o.title}

> ${o.summary}

- URL: ${SITE_URL}/opportunities/${o.slug}
- Type: ${label(OPPORTUNITY_TYPES, o.type)}
- Level: ${label(LEVELS, o.level)}
- Funding: ${label(FUNDING, o.funding)}${o.amount ? ` (${o.amount})` : ""}
- Provider: ${o.provider || "not stated"}
- Country: ${o.country || "not stated"}
- Deadline: ${deadlineText(o.deadline)}
- Last verified against the official source: ${o.verified_on ? formatDate(o.verified_on) : "not recorded"}
- Official page (apply here): ${o.official_url || "not stated"}

${o.body.trim()}

---
Source: ${SITE_NAME}. Always confirm details and deadlines on the official page before applying.
`;
}

export function articleMd(a: Article) {
  const section = Object.values(ARTICLE_SECTIONS).find((s) => s.category === a.category);
  return `# ${a.title}

> ${a.excerpt}

- URL: ${SITE_URL}/articles/${a.slug}
- Section: ${section ? `${section.kicker} (${SITE_URL}${section.path})` : label(ARTICLE_CATEGORIES, a.category)}
- Author: ${a.author || SITE_NAME}
- Published: ${a.published_on ? formatDate(a.published_on) : "not stated"} · Updated: ${formatDate(a.updated_at)}
- Reading time: ${readingMinutes(a.body)} min

${a.body.trim()}

---
Source: ${SITE_NAME}, ${SITE_URL}/articles/${a.slug}
`;
}

export function eventMd(e: EventItem) {
  return `# ${e.title}

> ${e.summary}

- URL: ${SITE_URL}/events/${e.slug}
- Kind: ${label(EVENT_KINDS, e.kind)} · ${label(EVENT_MODES, e.mode)}
- Starts: ${formatDateTime(e.starts_at)}${e.ends_at ? ` · Ends: ${formatDateTime(e.ends_at)}` : ""}
- Location: ${e.location || (e.mode === "online" ? "Online" : "not stated")}
- Organiser: ${e.organiser || "not stated"}
- Registration: ${e.registration_url || "not stated"}
- Add to calendar: ${SITE_URL}/events/${e.slug}/calendar.ics

${e.body.trim()}

---
Source: ${SITE_NAME}, ${SITE_URL}/events/${e.slug}
`;
}

// ── /llms.txt ────────────────────────────────────────────────────────────────
export async function llmsIndex() {
  const [articles, opps, events] = await Promise.all([latestArticles(200), listOpportunities(), upcomingEvents(100)]).then(
    ([a, o, e]) => [live(a), live(o), live(e)] as const);

  const bySection = Object.values(ARTICLE_SECTIONS).map((s) => {
    const items = articles.filter((a) => a.category === s.category);
    return `### ${s.kicker} — ${SITE_URL}${s.path}\n${s.intro}\n${items.map((a) => `- [${a.title}](${SITE_URL}/articles/${a.slug}.md): ${a.excerpt}`).join("\n") || "- Nothing published yet."}`;
  }).join("\n\n");

  const byType = Object.entries(OPPORTUNITY_TYPES).map(([type, name]) => {
    const items = opps.filter((o) => o.type === type);
    if (!items.length) return "";
    return `### ${name}\n${items.map((o) => `- [${o.title}](${SITE_URL}/opportunities/${o.slug}.md): ${o.summary} Deadline: ${deadlineText(o.deadline)}. ${label(FUNDING, o.funding)}${o.country ? `, ${o.country}` : ""}.`).join("\n")}`;
  }).filter(Boolean).join("\n\n");

  return `# ${SITE_NAME}

> Verified scholarships, research grants, academic jobs, events and practical guides for students and researchers worldwide. Free to use.

${ABOUT}

Last updated: ${today()}. Every link below also has a clean Markdown version (shown); the human page is the same URL without ".md".

## Main pages
- [Opportunities](${SITE_URL}/opportunities): open scholarships, fellowships, grants, jobs and programmes, filterable by type, level, funding and country
- By type: [Scholarships](${SITE_URL}/scholarships) ([fully funded](${SITE_URL}/scholarships/fully-funded), [master's](${SITE_URL}/scholarships/masters), [PhD](${SITE_URL}/scholarships/phd)), [Fellowships](${SITE_URL}/fellowships), [Research grants](${SITE_URL}/research-grants), [Academic jobs](${SITE_URL}/academic-jobs), [Programmes](${SITE_URL}/programmes); [closed opportunities with reopen alerts](${SITE_URL}/opportunities/closed)
- [Research](${SITE_URL}/research), [Knowledge](${SITE_URL}/knowledge), [Learning](${SITE_URL}/learning): the three article sections; [all articles](${SITE_URL}/articles)
- [Events](${SITE_URL}/events): upcoming conferences, webinars and workshops
- [Suggest something](${SITE_URL}/submit) · [Newsletter](${SITE_URL}/newsletter) · [Scholar stories](${SITE_URL}/testimonials)
- [Our family of services](${SITE_URL}/our-family): Optimistic Scholar is part of Optimistic Concept Services (https://optimisticservice.nl/), alongside the peer-reviewed IJCRIC journal (https://ijcric.org/), research support, training, media and travel services
- [About & how we verify](${SITE_URL}/about) · [Privacy](${SITE_URL}/privacy) · [Disclaimer & editorial policy](${SITE_URL}/disclaimer) · [Contact](${SITE_URL}/contact)

${FAQ}

${CITE}

## Open opportunities (${opps.length})
${byType || "None open right now."}

## Articles (${articles.length})
${bySection}

## Upcoming events (${events.length})
${events.map((e) => `- [${e.title}](${SITE_URL}/events/${e.slug}.md): ${e.summary} ${formatDateTime(e.starts_at)}, ${e.mode === "online" ? "online" : e.location || label(EVENT_MODES, e.mode)}.`).join("\n") || "- None scheduled."}

## Optional
- [Everything in one file](${SITE_URL}/llms-full.txt)
- [RSS feed](${SITE_URL}/feed.xml)
- [Sitemap](${SITE_URL}/sitemap.xml)
`;
}

// ── /llms-full.txt ───────────────────────────────────────────────────────────
export async function llmsFull() {
  const [articles, opps, events] = await Promise.all([latestArticles(300), listOpportunities(), upcomingEvents(200)]).then(
    ([a, o, e]) => [live(a), live(o), live(e)] as const);
  return [
    `# ${SITE_NAME} — full content\n\nGenerated ${today()} from ${SITE_URL}. ${opps.length} open opportunities, ${articles.length} articles, ${events.length} upcoming events.\n\n${ABOUT}\n\n${FAQ}\n\n${CITE}`,
    `# Open opportunities (${opps.length})`, ...opps.map(opportunityMd),
    `# Articles (${articles.length})`, ...articles.map(articleMd),
    `# Upcoming events (${events.length})`, ...events.map(eventMd),
  ].join("\n\n---\n\n");
}

export const textResponse = (body: string, type = "text/plain") => new Response(body, {
  headers: {
    "Content-Type": `${type}; charset=utf-8`,
    "Cache-Control": "public, max-age=900, stale-while-revalidate=3600",
    // Keep these alternate formats out of search results (the HTML pages are the canonical ones).
    "X-Robots-Tag": "noindex",
  },
});
