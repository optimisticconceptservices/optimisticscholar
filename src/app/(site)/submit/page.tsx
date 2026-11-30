import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { SuggestForm } from "@/components/Forms";
import { Icon, type IconName } from "@/components/Icon";
import { FadeIn } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Suggest an Opportunity, Event or Article",
  description: "Universities, funders, organisers and researchers can suggest scholarships, grants, jobs, events and guest articles for Optimistic Scholar. Listings are free.",
  alternates: { canonical: "/submit" },
};

const STEPS: [IconName, string, string][] = [
  ["mail", "Send it in", "Tell us about the opportunity, event, article idea or organisation."],
  ["check", "We verify it", "We check every detail against the official source. Nothing goes live unverified."],
  ["globe", "It reaches scholars", "Published listings appear on the site, in search and in our newsletter."],
];

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  return (
    <>
      <PageHeader kicker="Get listed" title="Suggest something for the site"
        intro="Know a scholarship, grant, job or event our readers should see? Want to write a guide, or feature your university? Listings are free." />
      <Container className="grid gap-12 py-12 lg:grid-cols-[1fr_340px]">
        <FadeIn><SuggestForm defaultKind={kind} /></FadeIn>
        <aside className="space-y-6">
          <div className="rounded-2xl border border-line bg-muted p-6">
            <p className="font-serif text-xl text-navy">How it works</p>
            <ol className="mt-4 space-y-4">
              {STEPS.map(([icon, title, body]) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-white"><Icon name={icon} size={17} /></span>
                  <span><span className="block font-semibold text-ink">{title}</span><span className="text-sm text-ink-2">{body}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl border border-line p-6 text-sm text-ink-2">
            <p className="font-semibold text-ink">What we publish</p>
            <p className="mt-2">Genuine opportunities from universities, governments, foundations and established employers, with an official link. We do not list paid application services or anything that charges applicants a fee to be considered.</p>
          </div>
        </aside>
      </Container>
    </>
  );
}
