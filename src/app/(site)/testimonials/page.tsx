import type { Metadata } from "next";
import { listTestimonials } from "@/lib/data";
import { Container, EmptyState, PageHeader } from "@/components/ui";
import { Avatar } from "@/components/Thumb";
import { TestimonialForm } from "@/components/Forms";
import { FadeIn, Stagger, StaggerItem } from "@/components/Motion";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scholar Stories",
  description: "Students, researchers and academics share how Optimistic Scholar helped them find funding, apply and grow. Share your own story.",
  alternates: { canonical: "/testimonials" },
};

export default async function TestimonialsPage() {
  const items = await listTestimonials(60);
  return (
    <>
      <PageHeader kicker="Community" title="Scholar stories"
        intro="Real experiences from students, researchers and academics in our community. Every story is shared with the person's permission." />
      <Container className="py-12">
        {items.length ? (
          <Stagger className="columns-1 gap-6 md:columns-2 lg:columns-3 [&>*]:mb-6 [&>*]:break-inside-avoid">
            {items.map((t) => (
              <StaggerItem key={t.id}>
                <figure className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
                  <span aria-hidden className="font-serif text-5xl leading-none text-red">&ldquo;</span>
                  <blockquote className="-mt-3 leading-relaxed text-ink">{t.quote}</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3">
                    <Avatar name={t.title} src={t.photo_url} />
                    <span><span className="block font-semibold text-navy">{t.title}</span><span className="text-sm text-ink-3">{t.role}</span></span>
                  </figcaption>
                </figure>
              </StaggerItem>
            ))}
          </Stagger>
        ) : <EmptyState title="No stories yet" body="Be the first to share yours below." />}

        <FadeIn inView className="mx-auto mt-16 max-w-3xl rounded-3xl border border-line bg-muted p-6 sm:p-10" >
          <h2 id="share" className="scroll-mt-28 text-3xl">Share your story</h2>
          <p className="mt-2 text-ink-2">Did a listing or guide here help you? Tell us — it encourages others to apply. We review every story before it appears.</p>
          <div className="mt-6"><TestimonialForm /></div>
        </FadeIn>
      </Container>
    </>
  );
}
