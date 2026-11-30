import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { ContactForm } from "@/components/Forms";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Ask a question, submit an opportunity, propose a partnership or report an error.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return (
    <>
      <PageHeader kicker="Contact" title="Get in touch"
        intro="Questions, partnership ideas, an opportunity to list, or a correction — we read every message." />
      <Container className="grid gap-12 py-12 lg:grid-cols-[1fr_340px]">
        <div className="max-w-2xl"><ContactForm defaultTopic={topic} /></div>
        <aside className="space-y-4 text-ink-2">
          <div className="rounded-2xl border border-line bg-muted p-6">
            <p className="font-semibold text-navy">Submitting an opportunity?</p>
            <p className="mt-2 text-sm">Include a link to the official page, the deadline, and who can apply. We verify every listing before it goes live.</p>
          </div>
          <div className="rounded-2xl border border-line bg-muted p-6">
            <p className="font-semibold text-navy">Please note</p>
            <p className="mt-2 text-sm">We can&apos;t submit applications for you or guarantee results. Never send passport numbers, bank details or passwords.</p>
          </div>
        </aside>
      </Container>
    </>
  );
}
