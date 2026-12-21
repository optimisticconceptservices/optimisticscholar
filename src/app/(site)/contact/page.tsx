import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { ContactForm } from "@/components/Forms";
import { Icon } from "@/components/Icon";
import { WhatsAppCallout } from "@/components/WhatsAppCallout";
import { COMMUNITY_CHANNELS } from "@/lib/community";
import { CONTACT, PARENT } from "@/lib/network";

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
        <div className="max-w-2xl">
          <ContactForm defaultTopic={topic} />
          <div className="mt-10 grid gap-4 text-ink-2 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-muted p-6">
              <p className="font-semibold text-navy">Submitting an opportunity?</p>
              <p className="mt-2 text-sm">Include a link to the official page, the deadline, and who can apply. We verify every listing before it goes live.</p>
            </div>
            <div className="rounded-2xl border border-line bg-muted p-6">
              <p className="font-semibold text-navy">Please note</p>
              <p className="mt-2 text-sm">We can&apos;t submit applications for you or guarantee results. Never send passport numbers, bank details or passwords.</p>
            </div>
          </div>
        </div>
        <aside className="space-y-4 text-ink-2">
          <div className="rounded-2xl border border-line bg-surface p-6">
            <p className="font-semibold text-navy">Reach us directly</p>
            <ul className="mt-3 space-y-3 text-sm">
              <li className="flex gap-3"><Icon name="mail" size={18} className="mt-0.5 shrink-0 text-navy" /><a href={`mailto:${CONTACT.email}`} className="underline">{CONTACT.email}</a></li>
              <li className="flex gap-3"><Icon name="whatsapp" size={18} weight="fill" className="mt-0.5 shrink-0 text-[#1a9e4b]" /><span>Support (call or WhatsApp):<br /><a href={CONTACT.support.whatsapp} target="_blank" rel="noopener noreferrer" className="font-medium underline">{CONTACT.support.display}</a></span></li>
              <li className="flex gap-3"><Icon name="phone" size={18} className="mt-0.5 shrink-0 text-navy" /><span>{CONTACT.phones.map((p) => <span key={p.tel} className="block"><a href={`tel:${p.tel}`} className="underline">{p.display}</a> <span className="text-ink-3">({p.region})</span></span>)}</span></li>
              {CONTACT.offices.map((o) => (
                <li key={o.city} className="flex gap-3"><Icon name="pin" size={18} className="mt-0.5 shrink-0 text-navy" /><span>{o.street}, {o.city}, {o.country}</span></li>
              ))}
            </ul>
            {COMMUNITY_CHANNELS.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {COMMUNITY_CHANNELS.map((c) => (
                  <a key={c.name} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.name} title={c.name} className="grid h-9 w-9 place-items-center rounded-full border border-line text-navy hover:bg-muted"><Icon name={c.icon} size={17} weight="fill" /></a>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-ink-3">Optimistic Scholar is run by {PARENT.name}.</p>
          </div>
          <WhatsAppCallout placement="contact" compact />
        </aside>
      </Container>
    </>
  );
}
