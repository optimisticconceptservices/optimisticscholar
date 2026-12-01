import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/format";

/**
 * Search engines and AI assistants are welcome everywhere except the admin.
 * AI crawlers are listed by name so the intent is explicit: being readable by
 * ChatGPT, Claude, Perplexity, Gemini and others helps people discover listings.
 * (To opt out of AI training later, move a bot from AI_BOTS to a disallow rule.)
 */
const AI_BOTS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",           // OpenAI
  "ClaudeBot", "Claude-User", "Claude-SearchBot",      // Anthropic
  "PerplexityBot", "Perplexity-User",                   // Perplexity
  "Google-Extended", "Applebot-Extended",               // Gemini / Apple Intelligence
  "Amazonbot", "DuckAssistBot", "Meta-ExternalAgent", "CCBot",
];

/**
 * Not worth crawling: the admin, the analytics endpoint, internal search results and
 * re-sorted copies of listing pages (Google advises blocking these to save crawl budget).
 */
const CRAWL_WASTE = ["/admin", "/api/", "/*?q=", "/*&q=", "/*?sort=", "/*&sort=", "/*?status=", "/*&status="];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: CRAWL_WASTE },
      { userAgent: AI_BOTS, allow: ["/", "/llms.txt", "/llms-full.txt"], disallow: CRAWL_WASTE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
