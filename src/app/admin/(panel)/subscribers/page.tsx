import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { deleteSubscriber } from "../../actions";

export default async function SubscribersPage() {
  await requireAdmin();
  const rows = await query<{ id: number; email: string; created_at: string }>("SELECT * FROM subscribers ORDER BY created_at DESC LIMIT 5000");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl">Subscribers</h1>
          <p className="mt-1 text-sm text-ink-2">{rows.length} {rows.length === 1 ? "person" : "people"}. Export to import into your email tool (e.g. Mailchimp, Brevo).</p>
        </div>
        <a href="/admin/subscribers/export" className="btn btn-navy btn-sm">Download CSV</a>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-muted text-xs uppercase tracking-wide text-ink-3">
            <tr><th className="px-4 py-3">Email</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">{s.email}</td>
                <td className="px-4 py-3 text-ink-3">{formatDate(s.created_at)}</td>
                <td className="px-4 py-3 text-right">
                  <form action={deleteSubscriber.bind(null, s.id)}><button className="text-sm text-bad hover:underline">Remove</button></form>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={3} className="px-4 py-10 text-center text-ink-3">No subscribers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
