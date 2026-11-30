import "server-only";
import { latestArticles, listOpportunities, upcomingEvents } from "./data";
import { ARTICLE_CATEGORIES, EVENT_KINDS, EVENT_MODES, FUNDING, LEVELS, OPPORTUNITY_TYPES, label } from "./labels";
import { deadlineText, formatDate, formatDateTime, SITE_NAME, SITE_URL } from "./format";

/**
 * Plain-text "knowledge files" for AI assistants and answer engines
 * (the llms.txt convention: https://llmstxt.org). Built live from published content.
 */
const ABOUT = `${SITE_NAME} is a global academic platform run by Optimistic Concept Services. It helps students, researchers, academics and institutions find verified opportunities — scholarships, fellowships, research grants, academic jobs and programmes — and publishes practical guides on applying, academic writing, research methods and academic careers. It also lists academic conferences, webinars and workshops.

Key facts:
- Every opportunity links to its official source and shows the date it was last verified.
- Listings are free to read and free to submit; the site never charges applicants.
- Anyone can suggest an opportunity, event, guest article or organisation at ${SITE_URL}/submit.
- Free newsletter with topic choices: ${SITE_URL}/newsletter.
- Editorial and verification policy: ${SITE_URL}/disclaimer and ${SITE_URL}/about#how-we-verify.
- Contact: ${SITE_URL}/contact.`;

export async function llmsIndex() {
  const [articles, opps, events] = await Promise.all([latestArticles(100), listOpportunities(), upcomingEvents(50)]);
  return `# ${SITE_NAME}

> Verified scholarships, research grants, academic jobs, events and practical guides for students and researchers worldwide.

${ABOUT}

## Main sections
- [Opportunities](${SITE_URL}/opportunities): open scholarships, fellowships, grants, jobs and programmes, filterable by type, level, funding and country
- [Guides & Research](${SITE_URL}/articles): all articles, also split into [Research](${SITE_URL}/research), [Knowledge](${SITE_URL}/knowledge) and [Learning](${SITE_URL}/learning)
- [Events](${SITE_URL}/events): upcoming academic conferences, webinars and workshops
- [Scholar stories](${SITE_URL}/testimonials): experiences shared by the community
- [About](${SITE_URL}/about): who runs the site and how listings are verified

## Guides
${articles.map((a) => `- [${a.title}](${SITE_URL}/articles/${a.slug}): ${a.excerpt}`).join("\n") || "- None published yet."}

## Open opportunities
${opps.map((o) => `- [${o.title}](${SITE_URL}/opportunities/${o.slug}): ${o.summary} (${label(OPPORTUNITY_TYPES, o.type)}; deadline: ${deadlineText(o.deadline)})`).join("\n") || "- None open right now."}

## Upcoming events
${events.map((e) => `- [${e.title}](${SITE_URL}/events/${e.slug}): ${e.summary} (${formatDateTime(e.starts_at)})`).join("\n") || "- None scheduled."}

## Optional
- [Full content in one file](${SITE_URL}/llms-full.txt)
- [RSS feed](${SITE_URL}/feed.xml)
- [Sitemap](${SITE_URL}/sitemap.xml)
`;
}

export async function llmsFull() {
  const [articles, opps, events] = await Promise.all([latestArticles(200), listOpportunities(), upcomingEvents(100)]);
  const today = new Date().toISOString().slice(0, 10);
  const parts = [`# ${SITE_NAME} — full content\n\nGenerated ${formatDate(today)}. Source: ${SITE_URL}\n\n${ABOUT}`];

  parts.push(`# Open opportunities (${opps.length})`);
  for (const o of opps) {
    parts.push(`## ${o.title}
URL: ${SITE_URL}/opportunities/${o.slug}
Type: ${label(OPPORTUNITY_TYPES, o.type)} | Level: ${label(LEVELS, o.level)} | Funding: ${label(FUNDING, o.funding)}
Provider: ${o.provider || "—"} | Country: ${o.country || "—"} | Value: ${o.amount || "—"}
Deadline: ${deadlineText(o.deadline)} | Last verified: ${o.verified_on ? formatDate(o.verified_on) : "—"}
Official page: ${o.official_url || "—"}

${o.summary}

${o.body}`);
  }

  parts.push(`# Guides & research (${articles.length})`);
  for (const a of articles) {
    parts.push(`## ${a.title}
URL: ${SITE_URL}/articles/${a.slug}
Category: ${label(ARTICLE_CATEGORIES, a.category)} | Author: ${a.author || SITE_NAME} | Published: ${a.published_on ? formatDate(a.published_on) : "—"}

${a.excerpt}

${a.body}`);
  }

  parts.push(`# Upcoming events (${events.length})`);
  for (const e of events) {
    parts.push(`## ${e.title}
URL: ${SITE_URL}/events/${e.slug}
${label(EVENT_KINDS, e.kind)} · ${label(EVENT_MODES, e.mode)} | Starts: ${formatDateTime(e.starts_at)}${e.ends_at ? ` | Ends: ${formatDateTime(e.ends_at)}` : ""}
Location: ${e.location || (e.mode === "online" ? "Online" : "—")} | Organiser: ${e.organiser || "—"}
Registration: ${e.registration_url || "—"}

${e.summary}

${e.body}`);
  }
  return parts.join("\n\n---\n\n") + "\n";
}

export const textResponse = (body: string) => new Response(body, {
  headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=1800", "X-Robots-Tag": "noindex" },
});
