import type { Metadata } from "next";
import Link from "next/link";
import { Container, Kicker } from "@/components/ui";
import { TestimonialForm } from "@/components/Forms";
import { Icon, type IconName } from "@/components/Icon";

export const metadata: Metadata = {
  title: "Share Your Story",
  description: "Did Optimistic Scholar help you find a scholarship, grant, job or guide? Share your story to encourage other scholars.",
  alternates: { canonical: "/share-your-story" },
  // A form, not content: keep it out of search results but let people share the link.
  robots: { index: false, follow: true },
  openGraph: { title: "Share your story with Optimistic Scholar", description: "Your experience could help another scholar take the first step." },
};

const PROMPTS: [IconName, string][] = [
  ["trophy", "What did you apply for, and what happened?"],
  ["idea", "How did a listing or guide here help you?"],
  ["users", "What would you tell someone about to apply?"],
];

export default function ShareYourStoryPage() {
  return (
    <>
      <section className="border-b border-line bg-soft">
        <Container className="py-12 sm:py-16">
          <Kicker>Scholar stories</Kicker>
          <h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl">Share your story</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">
            Won a scholarship, landed a research post, or found a guide that helped? A few sentences from you can give another scholar the confidence to apply.
          </p>
        </Container>
      </section>
      <Container className="grid gap-12 py-12 lg:grid-cols-[1fr_340px]">
        <div className="max-w-2xl">
          <TestimonialForm />
        </div>
        <aside className="space-y-6">
          <div className="rounded-2xl border border-line bg-muted p-6">
            <p className="font-serif text-xl text-navy">Not sure what to write?</p>
            <ul className="mt-4 space-y-3">
              {PROMPTS.map(([icon, text]) => (
                <li key={text} className="flex gap-3 text-ink-2"><Icon name={icon} size={20} weight="duotone" className="mt-0.5 text-navy" />{text}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink-3">Two or three honest sentences are perfect.</p>
          </div>
          <div className="rounded-2xl border border-line p-6 text-sm text-ink-2">
            <p className="font-semibold text-ink">Your privacy</p>
            <p className="mt-2">We only publish your name, role, achievement and story, and only after reviewing it. Your email is never shown. You can ask us to remove your story at any time.</p>
            <Link href="/testimonials" className="mt-3 inline-flex items-center gap-1 font-semibold text-navy hover:text-red">Read other stories <Icon name="arrow" size={14} /></Link>
          </div>
        </aside>
      </Container>
    </>
  );
}
