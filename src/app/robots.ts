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

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin"] },
      { userAgent: AI_BOTS, allow: ["/", "/llms.txt", "/llms-full.txt"], disallow: ["/admin"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
