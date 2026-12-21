/**
 * Shows what people really type into Google about a topic (its autocomplete suggestions).
 *
 *   node scripts/search-suggestions.mjs "gates cambridge scholarship" "motivation letter" [--country=ng,ke]
 *
 * Give the bare topic. Adding words such as "how to" pushes the answers in that direction.
 * Suggestions show wording and intent, not search volume.
 */
const args = process.argv.slice(2);
const countries = (args.find((a) => a.startsWith("--country="))?.slice(10) || "ng,ke").split(",");
const topics = args.filter((a) => !a.startsWith("--"));
if (!topics.length) { console.error('Usage: node scripts/search-suggestions.mjs "topic" ["topic 2"] [--country=ng,ke]'); process.exit(1); }

const INTENTS = {
  "requirements / eligibility": /requirement|eligib|criteria|age limit|countries|courses|experience|who can/,
  "how to apply / portal": /apply|application|portal|login|website/,
  "deadline / dates": /deadline|date|opening|last|closing/,
  "money": /how much|amount|stipend|cover|benefit|salary/,
  "sample / template / pdf": /sample|example|template|pdf|format/,
  "essay / interview": /essay|statement|letter|interview|exam/,
  "meaning / basics": /meaning|what is|definition|types/,
  "chances / is it real": /how competitive|acceptance|legit|scam|reddit|worth/,
};
for (const topic of topics) {
  const found = new Set();
  for (const gl of countries) {
    try {
      const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=${gl}&q=${encodeURIComponent(topic)}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
      for (const s of JSON.parse(new TextDecoder().decode(await r.arrayBuffer()))[1]) found.add(s);
    } catch (e) { console.error(`(${gl}: no answer, ${e.message})`); }
  }
  const list = [...found];
  console.log(`\n## ${topic}\n${list.map((s) => `- ${s}`).join("\n")}`);
  const hits = Object.entries(INTENTS).map(([k, re]) => [k, list.filter((s) => re.test(s.replace(topic, ""))).length]).filter(([, n]) => n);
  console.log(`Intents: ${hits.sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join(", ") || "none clear"}`);
}
