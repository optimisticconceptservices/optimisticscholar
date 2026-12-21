/** Finds the flag (or map) artwork for an opportunity's "country" text. Files: public/images/flags. */

const ALIASES: Record<string, string> = {
  uk: "gb", "great britain": "gb", england: "gb", scotland: "gb", wales: "gb", "northern ireland": "gb",
  usa: "us", us: "us", "united states of america": "us", america: "us",
  turkey: "tr", "türkiye": "tr", turkiye: "tr", holland: "nl", "the netherlands": "nl", "the gambia": "gm",
  "czech republic": "cz", "ivory coast": "ci", "cote d'ivoire": "ci", "south korea": "kr", korea: "kr", "republic of korea": "kr",
  uae: "ae", "hong kong": "hk", macau: "mo", "democratic republic of the congo": "cd", "dr congo": "cd", drc: "cd",
  "republic of the congo": "cg", congo: "cg", "cape verde": "cv", swaziland: "sz", burma: "mm", myanmar: "mm", "cocos islands": "cc", "russian federation": "ru",
  palestine: "ps", "vatican city": "va", "viet nam": "vn", "brunei darussalam": "bn",
  europe: "eu", "european union": "eu", eu: "eu",
  africa: "africa", "sub-saharan africa": "africa", "west africa": "africa", "east africa": "africa", "southern africa": "africa", "north africa": "africa",
};

/** Codes Intl names that are not countries, or that have no flag file. */
const NO_FLAG = new Set(["AC", "CQ", "EA", "EZ", "QO", "TA", "XA", "XB", "ZZ"]);

let names: Map<string, string> | null = null;
function byName() {
  if (names) return names;
  names = new Map(Object.entries(ALIASES));
  const en = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    const name = code === "UK" || code === "EU" ? undefined : en.of(code);
    if (!name || NO_FLAG.has(code)) continue;
    // Withdrawn codes share a name with their successor (DD and DE are both "Germany"): keep the current one.
    const current = new Intl.Locale(`und-${code}`).region!.toLowerCase();
    for (const n of [name.toLowerCase(), name.toLowerCase().replace(" & ", " and ")]) if (!names.has(n)) names.set(n, current);
  }
  return names;
}

/** Artwork codes, one per place named: "France, Italy" → ["fr", "it"]. Anything unrecognised → ["world"]. */
export function countryArt(country: string): string[] {
  const clean = (s: string) => s.trim().toLowerCase().replace(/^the /, "").replace(/’/g, "'");
  const find = (s: string) => byName().get(clean(s)) ?? byName().get(clean(s).replace(/'/g, "’"));
  const text = country.replace(/\([^)]*\)/g, "");
  // Commas first, then "and", so "Trinidad and Tobago" stays one country.
  const codes = [...new Set(text.split(/[,;/]/).flatMap((p) => find(p) ?? p.split(/ and | & /i).map(find)).filter((c): c is string => !!c))];
  return codes.length ? codes : ["world"];
}

/** Flag picture for small thumbnails. */
export const flagThumb = (country: string) => `/images/flags/${countryArt(country)[0]}-sq.jpg`;
