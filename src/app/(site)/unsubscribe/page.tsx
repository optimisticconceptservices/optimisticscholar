import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import { verifyUnsubscribe } from "@/lib/email";
import { UnsubscribeForm } from "./UnsubscribeForm";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

/** Opened from the link in an email. Asks for one click so link scanners can't unsubscribe people by accident. */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ e?: string; t?: string }> }) {
  const { e, t } = await searchParams;
  const email = verifyUnsubscribe(e, t);
  return (
    <Container className="max-w-xl py-16 sm:py-24">
      <h1 className="text-4xl">Unsubscribe</h1>
      {email ? (
        <>
          <p className="mt-4 text-lg text-ink-2">Stop sending Optimistic Scholar emails to <strong className="text-ink">{email}</strong>? Your address will be deleted from our list.</p>
          <UnsubscribeForm e={e!} t={t!} />
        </>
      ) : (
        <p className="mt-4 text-lg text-ink-2">
          This link is not valid or has been cut short. Please use the unsubscribe link at the bottom of your latest email, or{" "}
          <Link href="/contact?topic=privacy" className="font-semibold text-navy underline">contact us</Link> and we will remove you.
        </p>
      )}
    </Container>
  );
}
