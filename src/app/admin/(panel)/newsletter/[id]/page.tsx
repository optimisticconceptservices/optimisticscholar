import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { emailReady, newsletterMail } from "@/lib/email";
import { NEWSLETTER_TOPICS } from "@/lib/labels";
import { NewsletterEditor } from "./NewsletterEditor";

// Sending to a large list can take a while.
export const maxDuration = 300;

export default async function NewsletterPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const n = await queryOne<{ id: number; subject: string; preheader: string; body: string; audience: string; status: string; sent_count: number }>(
    "SELECT * FROM newsletters WHERE id = ?", [id]);
  if (!n) notFound();
  // Audience sizes for the picker.
  const counts: Record<string, number> = {};
  const all = await query<{ interests: string }>("SELECT interests FROM subscribers");
  counts.all = all.length;
  for (const t of Object.keys(NEWSLETTER_TOPICS)) counts[t] = all.filter((s) => !s.interests || `,${s.interests},`.includes(`,${t},`)).length;
  const preview = newsletterMail({ to: "preview@example.com", subject: n.subject, preheader: n.preheader, markdown: n.body }).html;
  return (
    <>
      <Link href="/admin/newsletter" className="text-sm text-ink-3 hover:text-navy">← All newsletters</Link>
      <h1 className="mt-2 text-3xl">{n.status === "draft" ? "Edit newsletter" : "Sent newsletter"}</h1>
      <div className="mt-6 grid gap-8 xl:grid-cols-2">
        <NewsletterEditor n={n} counts={counts} canEmail={emailReady()} />
        <div>
          <p className="label">Preview (save to refresh)</p>
          <iframe title="Newsletter preview" srcDoc={preview} sandbox="" className="h-[900px] w-full rounded-2xl border border-line bg-white" />
        </div>
      </div>
    </>
  );
}
