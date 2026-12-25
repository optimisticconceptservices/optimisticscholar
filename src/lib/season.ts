/**
 * Which greeting to show on a date (the visitor's own date). It repeats every year by itself:
 *   1–24 December, 29–31 December   small Christmas greeting
 *   25 December                     Christmas card
 *   26 December                     Boxing Day card
 *   27–28 December                  Christmas and Boxing Day card
 *   1–3 January                     New Year card
 *   4–6 January                     small New Year greeting, gone on the 7th
 * To see any day early, open the site with ?greeting=2026-12-26 at the end of the address.
 */
export type Occasion = "christmas" | "boxing" | "both" | "newyear";

export type Season = {
  key: string;
  /** Set on the special days, which have their own card. */
  occasion?: Occasion;
  icon: "tree" | "sparkle" | "gift";
  title: string;
  text: string;
  year: number;
  cta?: { label: string; href: string };
};

export function seasonFor(d: Date): Season | null {
  const m = d.getMonth() + 1, day = d.getDate(), y = d.getFullYear();
  if (m === 12) {
    if (day === 25) return { key: `christmas-${y}`, occasion: "christmas", icon: "tree", year: y, title: "Merry Christmas",
      text: "Today, put the deadlines down. Eat well, laugh loudly and rest. Thank you for trusting us with your dreams this year." };
    if (day === 26) return { key: `boxing-${y}`, occasion: "boxing", icon: "gift", year: y, title: "Happy Boxing Day",
      text: "Today is for giving. If you know someone who deserves a chance, send them one scholarship. It costs nothing, and it could change their life.",
      cta: { label: "Find one to share", href: "/opportunities" } };
    if (day === 27 || day === 28) return { key: `both-${y}`, occasion: "both", icon: "gift", year: y, title: "Merry Christmas and Happy Boxing Day",
      text: "The food may be finishing, but our good wishes are not. We hope these days have brought you rest, family and joy." };
    return { key: `xmas-${y}`, icon: "tree", year: y, title: "Merry Christmas",
      text: "Wishing you joy, rest and a happy new year from all of us at Optimistic Scholar." };
  }
  if (m === 1 && day <= 3) return { key: `newyear-${y}`, occasion: "newyear", icon: "sparkle", year: y, title: `Happy New Year ${y}`,
    text: "A clean page. May this be the year the email begins with “Congratulations”. We will be here, finding opportunities and checking them for you.",
    cta: { label: "See what is open now", href: "/opportunities" } };
  if (m === 1 && day <= 6) return { key: `xmas-${y - 1}`, icon: "sparkle", year: y, title: `Happy New Year ${y}`,
    text: "May this be your year of new opportunities. We will keep finding them for you." };
  return null;
}
