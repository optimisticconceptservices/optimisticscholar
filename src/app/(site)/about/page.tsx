import type { Metadata } from "next";
import Link from "next/link";
import { CREDIT } from "@/lib/credit";
import { Container, PageHeader } from "@/components/ui";
import { AUTHORS } from "@/lib/authors";
import { AuthorAvatar } from "@/components/AuthorBox";

export const metadata: Metadata = {
  title: "About Us",
  description: "Optimistic Scholar connects students, researchers and institutions with verified academic opportunities and practical guidance.",
  alternates: { canonical: "/about" },
};

const STEPS = [
  ["Found at the source", "We only list opportunities we can trace to an official page from the university, funder or employer."],
  ["Checked before publishing", "An editor confirms the eligibility, funding and deadline against that official page."],
  ["Dated and re-checked", "Every listing shows when it was last verified. We re-check open listings regularly and mark closed ones."],
  ["Corrected quickly", "If something is wrong, tell us and we will fix it — usually within two working days."],
];

export default function AboutPage() {
  return (
    <>
      <PageHeader kicker="About" title="Opportunity should be easy to find — and trust"
        intro="Optimistic Scholar is a global academic platform from Optimistic Concept Services. We help students, researchers and academics find verified opportunities and the know-how to win them." />
      <Container className="py-14">
        <div className="grid gap-12 lg:grid-cols-2">
          <section>
            <h2 className="text-3xl">Our mission</h2>
            <div className="prose-os mt-5">
              <p>Too many talented people miss out on funding because good opportunities are scattered, out of date or hidden behind misleading listings.</p>
              <p>We bring them together in one place, check every one against its official source, and publish clear guides on applying, researching and publishing — free for everyone.</p>
            </div>
          </section>
          <section id="how-we-verify" className="reveal scroll-mt-24">
            <h2 className="text-3xl">How we verify</h2>
            <ol className="mt-5 space-y-4">
              {STEPS.map(([t, b], i) => (
                <li key={t} className="flex gap-4 rounded-2xl border border-line bg-surface p-5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy font-semibold text-white">{i + 1}</span>
                  <div><p className="font-semibold text-navy">{t}</p><p className="mt-1 text-ink-2">{b}</p></div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <section id="who-we-are" className="reveal mt-14 scroll-mt-24">
          <h2 className="text-3xl">Who writes for us</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {AUTHORS.map((w) => (
              <Link key={w.slug} href={`/authors/${w.slug}`} className="flex gap-4 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-navy/30">
                <AuthorAvatar author={w} size={56} />
                <div><p className="font-semibold text-navy">{w.name}</p><p className="text-sm text-ink-3">{w.role}</p><p className="mt-2 text-sm text-ink-2">{w.short}</p></div>
              </Link>
            ))}
          </div>
        </section>
        <div className="mt-14 flex flex-col items-start gap-4 rounded-2xl bg-soft p-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-serif text-2xl text-navy">Want to list an opportunity or work with us?</p>
          <Link href="/contact?topic=partnership" className="btn btn-navy">Get in touch</Link>
        </div>
        <p className="mt-8 text-sm text-ink-3">
          This website was designed and built by{" "}
          <a href={CREDIT.aboutHref} target="_blank" rel="noopener" className="font-semibold text-navy underline underline-offset-4 hover:text-red">{CREDIT.name}</a>.
        </p>
      </Container>
    </>
  );
}
