import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { NewsletterSignup, UnsubscribeForm } from "@/components/Forms";
import { Icon, type IconName } from "@/components/Icon";
import { FadeIn } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Newsletter — Never Miss a Deadline",
  description: "Free email updates with verified scholarships, research grants, academic jobs, events and practical guides. Choose your topics; unsubscribe any time.",
  alternates: { canonical: "/newsletter" },
};

const PERKS: [IconName, string][] = [
  ["check", "Only verified opportunities, with official links"],
  ["clock", "Deadline reminders before applications close"],
  ["book", "New guides on applying, writing and research"],
  ["sliders", "Pick only the topics you care about"],
];

export default function NewsletterPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div aria-hidden className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/5" />
        <Container className="relative grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <FadeIn>
            <p className="mb-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/80"><span aria-hidden className="h-px w-8 bg-red" />Newsletter</p>
            <h1 className="text-4xl leading-tight text-white sm:text-5xl">Never miss an opportunity</h1>
            <p className="mt-4 max-w-lg text-lg text-white/80">A free, focused email with new scholarships, grants, jobs and guides — only what is verified and still open.</p>
            <ul className="mt-8 space-y-3">
              {PERKS.map(([icon, text]) => (
                <li key={text} className="flex items-center gap-3 text-white/90"><span className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><Icon name={icon} size={16} /></span>{text}</li>
              ))}
            </ul>
          </FadeIn>
          <FadeIn delay={0.12} className="rounded-3xl bg-surface p-6 text-ink shadow-[var(--shadow-pop)] sm:p-8">
            <NewsletterSignup />
          </FadeIn>
        </Container>
      </section>
      <Container className="max-w-2xl py-14">
        <h2 id="unsubscribe" className="scroll-mt-28 text-2xl">Unsubscribe</h2>
        <p className="mt-2 text-ink-2">Enter your email address and we will remove it straight away.</p>
        <div className="mt-5"><UnsubscribeForm /></div>
      </Container>
    </>
  );
}
