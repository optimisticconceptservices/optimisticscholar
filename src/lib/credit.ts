/**
 * Website designer credit (Elitechub).
 * - Footer (every page): rel="nofollow". Google's link-spam policy flags site-wide
 *   footer/template links that pass ranking signals; nofollow keeps both sites safe
 *   while visitors can still click through.
 * - About page (one page): a normal editorial link, which search engines may count.
 * Both carry UTM tags so Elitechub's analytics can see the visits this site sends.
 */
const BASE = "https://www.elitechub.com/";

export const CREDIT = {
  name: "Elitechub",
  footerHref: `${BASE}?utm_source=optimisticscholar&utm_medium=referral&utm_campaign=site_credit&utm_content=footer`,
  aboutHref: `${BASE}?utm_source=optimisticscholar&utm_medium=referral&utm_campaign=site_credit&utm_content=about_page`,
};
