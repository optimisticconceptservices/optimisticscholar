/** Finds the flag (or map) artwork for an opportunity's "country" text. Files: public/images/flags. */

const ALIASES: Record<string, string> = {
  uk: "gb", "great britain": "gb", england: "gb", scotland: "gb", wales: "gb", "northern ireland": "gb",
  usa: "us", us: "us", "united states of america": "us", america: "us",
  turkey: "tr", "türkiye": "tr", turkiye: "tr", holland: "nl", "the netherlands": "nl", "the gambia": "gm",
  "czech republic": "cz", "ivory coast": "ci", "cote d'ivoire": "ci", "south korea": "kr", korea: "kr", "republic of korea": "kr",
  uae: "ae", "hong kong": "hk", macau: "mo", "democratic republic of the congo": "cd", "dr congo": "cd", drc: "cd",
  "republic of the congo": "cg", congo: "cg", "cape verde": "cv", swaziland: "sz", burma: "mm", "russian federation": "ru",
  palestine: "ps", "vatican city": "va", "viet nam": "vn", "brunei darussalam": "bn",
  europe: "eu", "european union": "eu", eu: "eu",
  africa: "africa", "sub-saharan africa": "africa", "west africa": "africa", "east africa": "africa", "southern africa": "africa", "north africa": "africa",
};

let names: Map<string, string> | null = null;
function byName() {
  if (names) return names;
  names = new Map(Object.entries(ALIASES));
  const en = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    const name = code === "UK" || code === "EU" ? undefined : en.of(code);
    if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), code.toLowerCase());
  }
  return names;
}

/** Artwork codes, one per place named: "France, Italy" → ["fr", "it"]. Anything unrecognised → ["world"]. */
export function countryArt(country: string): string[] {
  const parts = country.replace(/\([^)]*\)/g, "").split(/,|;|\/| and | & /i).map((s) => s.trim().toLowerCase().replace(/^the /, "").replace(/’/g, "'")).filter(Boolean);
  const codes = [...new Set(parts.map((p) => byName().get(p) ?? byName().get(`the ${p}`)).filter((c): c is string => !!c))];
  return codes.length ? codes : ["world"];
}

/** Flag picture for small thumbnails. */
export const flagThumb = (country: string) => `/images/flags/${countryArt(country)[0]}-sq.jpg`;
