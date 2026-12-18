import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { emailReady } from "@/lib/email";
import { NEWSLETTER_TOPICS, label } from "@/lib/labels";
import { createNewsletter } from "../../newsletter-actions";

export default async function NewsletterListPage() {
  await requireAdmin();
  const rows = await query<{ id: number; subject: string; audience: string; status: string; sent_count: number; sent_at: string | null; updated_at: string }>(
    "SELECT id, subject, audience, status, sent_count, sent_at, updated_at FROM newsletters ORDER BY id DESC LIMIT 200");
  const subs = await queryOne<{ n: number }>("SELECT COUNT(*)::int AS n FROM subscribers");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl">Newsletter</h1>
          <p className="mt-1 text-sm text-ink-2">Write a newsletter and send it to your {subs?.n ?? 0} subscribers. A new draft starts with your latest open opportunities and articles; edit it as you like.</p>
        </div>
        <form action={createNewsletter}><button className="btn btn-red btn-sm">New newsletter</button></form>
      </div>
      {!emailReady() && (
        <div className="mt-6 rounded-2xl border border-warn/40 bg-warn/10 p-4 text-sm text-ink">
          <strong>Sending is not switched on yet.</strong> You can write and preview newsletters now. To send them, create a free Resend account, verify the domain optimisticscholar.com (it gives you DNS records to add in Namecheap), then add <code>RESEND_API_KEY</code> and <code>EMAIL_FROM</code> (for example <code>Optimistic Scholar &lt;news@optimisticscholar.com&gt;</code>) in Vercel and redeploy.
        </div>
      )}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-muted text-xs uppercase tracking-wide text-ink-3">
            <tr><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Audience</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((n) => (
              <tr key={n.id}>
                <td className="px-4 py-3"><Link href={`/admin/newsletter/${n.id}`} className="font-semibold text-navy hover:underline">{n.subject}</Link></td>
                <td className="px-4 py-3 text-ink-3">{n.audience === "all" ? "Everyone" : label(NEWSLETTER_TOPICS, n.audience)}</td>
                <td className="px-4 py-3">{n.status === "sent" ? <span className="text-ok">Sent to {n.sent_count}</span> : n.status === "sending" ? "Sending…" : <span className="text-ink-3">Draft</span>}</td>
                <td className="px-4 py-3 text-ink-3">{formatDate(n.sent_at ?? n.updated_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-4 py-10 text-center text-ink-3">No newsletters yet. Press “New newsletter” to start one.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
