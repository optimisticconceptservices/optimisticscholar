import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { ADS_ENABLED } from "@/lib/ads";

export const metadata: Metadata = {
  title: "Privacy & Cookie Policy",
  description: "How Optimistic Scholar collects, uses and protects personal data, your rights under the NDPA, GDPR and other laws, and how cookies and advertising work on this site.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "18 December 2026";

// Optional details shown in the policy when set (Vercel → Environment Variables).
const ADDRESS = (process.env.NEXT_PUBLIC_COMPANY_ADDRESS || "").trim();
const PRIVACY_EMAIL = (process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "").trim();
const CONTACT_LINE = [
  PRIVACY_EMAIL && `email [${PRIVACY_EMAIL}](mailto:${PRIVACY_EMAIL})`,
  "use our [contact form](/contact?topic=privacy) and choose \"Privacy / data request\"",
].filter(Boolean).join(", or ");

const ADS_SECTION = ADS_ENABLED ? `## Advertising and advertising cookies
We show advertising to keep Optimistic Scholar free. Ads are provided by **Google AdSense**.

- Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this website or other websites.
- Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this and/or other sites on the internet.
- You can opt out of personalised advertising at [Google Ads Settings](https://adssettings.google.com) or [www.aboutads.info](https://www.aboutads.info/choices).
- Learn more in [How Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites).

In the European Economic Area, the United Kingdom and Switzerland we ask for your consent before advertising cookies are used, through a Google-certified consent message. You can change your choice at any time with the "Privacy and cookie settings" link shown on the page.` : `## Advertising
We do not currently show advertising or use advertising cookies. If we introduce advertising (for example Google AdSense) to keep the site free, we will update this policy first and, where the law requires it, ask for your consent before any advertising cookies are set.`;

const TEXT = `*Last updated: ${UPDATED}*

This policy explains what personal data Optimistic Scholar collects, why, who processes it, how long we keep it, and the rights you have. It is written to meet the **Nigeria Data Protection Act 2023** (NDPA) and its General Application and Implementation Directive, the **EU and UK General Data Protection Regulation** (GDPR), the **California Consumer Privacy Act** (CCPA/CPRA), and similar laws such as South Africa's POPIA and the data protection acts of Kenya and Ghana.

## Who we are
Optimistic Scholar is run by **Optimistic Concept Services**, the data controller for personal data collected on this website.${ADDRESS ? ` Address: ${ADDRESS}.` : ""} To contact us about privacy, ${CONTACT_LINE}.

## What we collect and why

| What | Why | Legal basis |
| --- | --- | --- |
| **Newsletter / community sign-up:** email address; optionally first name and chosen topics; plus a record of your consent (which form, the wording shown, and the time) | To send the updates you asked for, and to prove you agreed | Your consent |
| **Contact form:** name, email address, message | To reply to you | Legitimate interest (answering your enquiry) |
| **Suggestions** (opportunities, events, articles, organisations): the details you enter, your name and email | To review and, where suitable, publish the suggestion, and to contact you about it | Legitimate interest |
| **Scholar stories:** name, role/country, story, email | To publish your story (only with the permission you give in the form); your email is never published | Your consent |
| **Technical data:** IP address, browser type and pages requested, kept briefly in server logs | To keep the site secure and working | Legitimate interest (security) |
| **Reopen alerts:** your email address and the opportunity you chose | To email you once when a closed opportunity reopens; then deleted | Your consent |
| **Usage statistics:** pages viewed, searches made on the site, and clicks on buttons such as "Apply" or "Share", with the referring website, country (from your connection) and device type. Instead of your IP address we store a code that changes every day, so you cannot be recognised from one day to the next or identified | To understand which opportunities and guides are useful and improve the site | Legitimate interest |
| **Page-speed measurements** (Vercel Speed Insights) | To keep pages fast; anonymous, no cookies, you cannot be identified | Legitimate interest |

We collect only what each form needs. Our usage statistics use **no cookies and no stored IP addresses**, and if your browser sends a "Do Not Track" or Global Privacy Control signal, we do not count your visit at all. We do not use your data for automated decision-making or profiling, and we **do not sell or share** your personal data for cross-context behavioural advertising.

## Cookies and similar storage
We use only strictly necessary storage, which does not need consent:

- your light/dark theme choice, whether you have dismissed or completed the "join" invitation, and whether you have closed the seasonal greeting, kept in your browser's local storage;
- a secure sign-in cookie for site administrators only.

None of these are used to track you.

${ADS_SECTION}

## Who processes your data
We use trusted service providers ("processors") under written agreements that require them to protect your data and use it only on our instructions:

- **Vercel Inc.**: website hosting (our servers run in Frankfurt, Germany; Vercel is a US company).
- **Supabase**: database hosting, in Frankfurt, Germany (EU). Data is encrypted at rest and in transit.
- **Resend, Inc.** (United States): sends our newsletter and the alerts you ask for. It receives only your email address and the message.
${ADS_ENABLED ? "- **Google**: advertising (see above).\n" : ""}
We never give your data to anyone else, except where the law requires it.

## International transfers
Your data is stored in the European Union (Germany), which has strong data protection law. Where data is transferred outside your country, including from Nigeria, we rely on safeguards recognised by the NDPA and GDPR, such as adequacy decisions and standard contractual clauses in our providers' data processing agreements.

## How long we keep it
- **Newsletter:** until you unsubscribe. We then delete your email address.
- **Contact messages and suggestions:** up to 24 months, then deleted automatically.
- **Reopen alerts:** until we email you that the opportunity has reopened, then deleted.
- **Usage statistics:** 13 months, then deleted automatically.
- **Published stories:** until you ask us to remove them.
- **Server logs:** a few days, by our hosting provider.

## Your rights
Depending on where you live, you can:

- **see** the personal data we hold about you (access) and get a copy (portability);
- **correct** it if it is wrong, or **delete** it;
- **object to** or **restrict** how we use it, including any direct marketing;
- **withdraw consent** at any time. Every email has an **Unsubscribe** link at the bottom that removes you in one click, or [use this page](/newsletter#unsubscribe); withdrawing does not affect what we did before.

To use these rights, ${CONTACT_LINE}. We reply within **30 days** and do not charge for reasonable requests. We may need to confirm your identity first.

If you are unhappy with how we handle your data, you can complain to your data protection authority: in Nigeria, the **Nigeria Data Protection Commission** ([ndpc.gov.ng](https://ndpc.gov.ng)); in the EU, your national authority; in the UK, the **Information Commissioner's Office** ([ico.org.uk](https://ico.org.uk)); in South Africa, the **Information Regulator**; in Kenya, the **Office of the Data Protection Commissioner**; in Ghana, the **Data Protection Commission**. We would appreciate the chance to put things right first.

**California residents:** we do not sell or share personal information, and we honour Global Privacy Control signals. You have the rights to know, delete, correct and not be discriminated against for using your rights.

## Children
The site is for students, researchers and academics. Under the NDPA a child is anyone under 18, so if you are under 18, please ask a parent or guardian before signing up or sending us information. We do not knowingly collect data from children under 13; if we learn we have, we delete it.

## How we protect your data
All connections use HTTPS. The database is encrypted at rest and locked so that only our website's server can read it. Forms are protected against spam and abuse, and admin access is password-protected and rate-limited. If a personal data breach happens that is likely to put you at risk, we will notify the Nigeria Data Protection Commission (within 72 hours) or other authorities as the law requires, and tell you without undue delay.

## Links to other websites
We link to official scholarship, university and funder websites. Their own privacy policies apply when you visit them.

## Changes to this policy
We will update this page when our practices change and change the "last updated" date above. If a change is significant, we will tell newsletter subscribers.`;

export default function PrivacyPage() {
  return (
    <>
      <PageHeader title="Privacy & cookie policy" intro="Plain-language details of what we collect, why, and the rights you have wherever you live." />
      <Container className="max-w-3xl py-12"><Markdown source={TEXT} /></Container>
    </>
  );
}
