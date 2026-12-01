import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { deleteRedirect, dismissBrokenLink } from "../../actions";
import { RedirectForm } from "./RedirectForm";

export const dynamic = "force-dynamic";

export default async function RedirectsPage() {
  await requireAdmin();
  const [redirects, broken] = await Promise.all([
    query<{ id: number; from_path: string; to_path: string; hits: number; created_at: string }>("SELECT * FROM redirects ORDER BY created_at DESC LIMIT 1000"),
    query<{ path: string; hits: number; referrer: string; last_seen: string }>("SELECT * FROM broken_links ORDER BY hits DESC, last_seen DESC LIMIT 100"),
  ]);
  return (
    <>
      <h1 className="text-3xl">Redirects</h1>
      <p className="mt-1 max-w-3xl text-sm text-ink-2">
        Send old addresses (for example from the WordPress site) to the right new page with a permanent redirect, so Google transfers their rankings.
        Old post addresses whose last part matches a current article, opportunity or event are forwarded automatically; add the rest here.
      </p>

      <section className="mt-6 rounded-2xl border border-line bg-surface p-5">
        <RedirectForm />
      </section>

      <section className="mt-8">
        <h2 className="font-sans text-lg font-semibold text-ink">Broken links to fix ({broken.length})</h2>
        <p className="mt-1 text-sm text-ink-2">Addresses that people or Google requested but that do not exist, most frequent first. Redirect each to the closest page, or dismiss it.</p>
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
          {broken.map((b) => (
            <li key={b.path} className="grid gap-2 p-4 lg:grid-cols-[1fr_1.2fr] lg:items-center">
              <div className="min-w-0">
                <code className="break-all text-sm text-ink">{b.path}</code>
                <p className="text-xs text-ink-3">{b.hits} {b.hits === 1 ? "visit" : "visits"} · last {formatDate(b.last_seen)}{b.referrer ? ` · from ${b.referrer}` : ""}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex-1"><RedirectForm from={b.path} compact /></div>
                <form action={dismissBrokenLink.bind(null, b.path)}><button className="btn btn-sm text-ink-3 hover:bg-soft">Dismiss</button></form>
              </div>
            </li>
          ))}
          {!broken.length && <li className="p-6 text-center text-sm text-ink-3">No broken links recorded.</li>}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-sans text-lg font-semibold text-ink">Saved redirects ({redirects.length})</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-muted text-xs uppercase tracking-wide text-ink-3">
              <tr><th className="px-4 py-3">From</th><th className="px-4 py-3">To</th><th className="px-4 py-3 text-right">Used</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {redirects.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5"><code className="break-all">{r.from_path}</code></td>
                  <td className="px-4 py-2.5"><code className="break-all">{r.to_path}</code></td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.hits}</td>
                  <td className="px-4 py-2.5 text-right"><form action={deleteRedirect.bind(null, r.id)}><button className="text-sm text-bad hover:underline">Delete</button></form></td>
                </tr>
              ))}
              {!redirects.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-3">No redirects yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
