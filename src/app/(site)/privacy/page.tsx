import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { ADS_ENABLED } from "@/lib/ads";

export const metadata: Metadata = {
  title: "Privacy & Cookie Policy",
  description: "What personal data Optimistic Scholar collects, how cookies and advertising work on this site, and your rights.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "29 November 2026";

// Starting draft — have it reviewed for your jurisdiction (e.g. GDPR in the Netherlands/EU, UK GDPR, NDPA in Nigeria) before launch.
const ADS_SECTION = ADS_ENABLED ? `## Advertising and cookies
We show advertising to keep Optimistic Scholar free. Ads are provided by **Google AdSense**.

- Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this website or other websites.
- Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this and/or other sites on the internet.
- You may opt out of personalised advertising by visiting [Google Ads Settings](https://adssettings.google.com). You can also opt out of some third-party vendors' use of cookies for personalised advertising at [www.aboutads.info](https://www.aboutads.info/choices).
- Learn more in [How Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites).

If you are in the European Economic Area, the United Kingdom or Switzerland, we ask for your consent before personalised ads or advertising cookies are used, through a consent message provided by Google (a Google-certified consent management platform). You can change your choice at any time using the "Privacy and cookie settings" link that appears on the page once you have made a choice.` : `## Cookies
We do not currently use advertising or tracking cookies. If we introduce advertising (for example Google AdSense) to keep the site free, we will update this policy first and, where the law requires it, ask for your consent before any advertising cookies are set.`;

const TEXT = `*Last updated: ${UPDATED}*

Optimistic Scholar is run by Optimistic Concept Services ("we", "us"). This policy explains what personal data we collect, why, and the choices you have.

## What we collect
- **Newsletter:** your email address, optionally your first name and the topics you choose, so we can send you the updates you asked for.
- **Contact form:** your name, email address and message, so we can reply.
- **Suggestions and stories:** when you suggest an opportunity or share your story, the details you enter plus your name and email. If we publish your story, only your name, role and story are shown — never your email.
- **Basic technical data:** our hosting provider keeps short-lived server logs (such as IP address and browser type) to keep the site secure.
- **Page speed:** anonymous measurements of how fast pages load (Vercel Speed Insights). No cookies are used and you cannot be identified from them.

We do not sell your personal data.

## Cookies and similar storage
Strictly necessary storage only: we remember your light/dark theme choice in your browser's local storage, and administrators receive a secure sign-in cookie. Neither is used for tracking.

${ADS_SECTION}

## Why we use your data (legal basis)
We use your data to send the newsletter you signed up for (consent), to answer your messages and review your submissions (legitimate interest), and to keep the site secure (legitimate interest).

## How long we keep it
Newsletter addresses are kept until you unsubscribe. Messages and suggestions are kept for up to 24 months, then deleted. Published stories stay until you ask us to remove them.

## Your rights
You can ask to see, correct or delete your data, or withdraw consent at any time. [Unsubscribe from the newsletter here](/newsletter#unsubscribe), or contact us through the [contact page](/contact). You also have the right to complain to your data protection authority.

## Children
This site is intended for students and researchers aged 16 and over. We do not knowingly collect data from younger children.

## Links to other websites
We link to official scholarship, university and funder websites. Their own privacy policies apply when you visit them.

## Changes
We will update this page if this policy changes and change the "last updated" date above.`;

export default function PrivacyPage() {
  return (
    <>
      <PageHeader title="Privacy & cookie policy" />
      <Container className="max-w-3xl py-12"><Markdown source={TEXT} /></Container>
    </>
  );
}
