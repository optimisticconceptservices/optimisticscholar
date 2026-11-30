import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { Markdown } from "@/components/Markdown";

export const metadata: Metadata = {
  title: "Disclaimer & Editorial Policy",
  description: "How Optimistic Scholar verifies listings, how we keep advertising separate from editorial content, and the limits of the information we publish.",
  alternates: { canonical: "/disclaimer" },
};

const TEXT = `## Information, not advice
Optimistic Scholar publishes information about scholarships, grants, jobs, events and academic topics to help you find and prepare for opportunities. It is general information, not legal, financial, immigration or professional advice.

## How we verify listings
Every opportunity links to its official source. We check details against that source before publishing and show the date it was last verified. Providers can change deadlines, eligibility and amounts at any time, so **always confirm on the official website before applying**. If you spot an error, please [report it](/contact?topic=correction) and we will correct it quickly.

## We never charge applicants
Listings on Optimistic Scholar are free to read and free to submit. We will never ask you for money to apply for a listed opportunity, and we do not list services that charge applicants to be considered. Be wary of anyone who does.

## Editorial independence
Our guides and articles are written or edited by the Optimistic Scholar team and named contributors. Where a guest author writes for us, their name is shown. Our content decisions are not influenced by advertisers.

## Advertising
This site may display advertising (for example through Google AdSense) to stay free. Ads are always clearly labelled "Advertisement" and kept separate from our editorial content. We do not endorse products or services shown in ads. See our [privacy & cookie policy](/privacy) for how advertising cookies work and how to opt out.

## External links
We link to third-party websites for your convenience. We are not responsible for their content, availability or privacy practices.

## Sample content
Some pages may temporarily show content marked "(Sample)" while the site is being set up. Sample listings are not real opportunities.`;

export default function DisclaimerPage() {
  return (
    <>
      <PageHeader title="Disclaimer & editorial policy" />
      <Container className="max-w-3xl py-12"><Markdown source={TEXT} /></Container>
    </>
  );
}
