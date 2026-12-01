import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getResource } from "@/lib/resources";
import { formatDate, formatDateTime, SITE_URL } from "@/lib/format";
import { CollectStories } from "./CollectStories";
import { label } from "@/lib/labels";

type Props = { params: Promise<{ table: string }>; searchParams: Promise<{ q?: string; deleted?: string }> };

export default async function ListPage({ params, searchParams }: Props) {
  await requireAdmin();
  const res = getResource((await params).table);
  if (!res) notFound();
  const { q, deleted } = await searchParams;
  const term = q?.trim().slice(0, 100);
  const rows = await query<Record<string, string | number | null>>(
    `SELECT * FROM ${res.key} ${term ? "WHERE title ILIKE ?" : ""} ORDER BY ${res.orderBy} LIMIT 500`, term ? [`%${term}%`] : []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl">{res.plural}</h1>
        <Link href={`/admin/${res.key}/new`} className="btn btn-red btn-sm">+ New {res.singular}</Link>
      </div>
      {deleted && <p role="status" className="mt-4 rounded-xl bg-ok/10 px-4 py-3 text-sm font-medium text-ok">Deleted.</p>}
      {res.key === "testimonials" && <CollectStories siteUrl={SITE_URL} waiting={rows.filter((r) => r.submitted && !r.published).length} />}
      <form className="mt-6 flex max-w-md gap-2" role="search">
        <label className="flex-1"><span className="sr-only">Search titles</span>
          <input name="q" type="search" defaultValue={term} placeholder="Search titles…" className="field" /></label>
        <button className="btn btn-outline">Search</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-muted text-xs uppercase tracking-wide text-ink-3">
            <tr>
              <th className="px-4 py-3 font-semibold">Title</th>
              {res.listColumns.map((c) => <th key={c.name} className="px-4 py-3 font-semibold">{c.label}</th>)}
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={String(r.id)} className="hover:bg-muted">
                <td className="max-w-[360px] px-4 py-3"><Link href={`/admin/${res.key}/${r.id}`} className="font-medium text-navy hover:underline">{String(r.title)}</Link></td>
                {res.listColumns.map((c) => {
                  const v = r[c.name] == null ? "" : String(r[c.name]);
                  return <td key={c.name} className="whitespace-nowrap px-4 py-3 text-ink-2">
                    {c.options ? label(c.options, v)
                      : !v ? "—"
                      : /^\d{4}-\d{2}-\d{2}T/.test(v) ? formatDateTime(v)   // date and time
                      : /^\d{4}-\d{2}-\d{2}/.test(v) ? formatDate(v)         // date
                      : v}</td>;
                })}
                <td className="px-4 py-3">
                  {r.published ? <span className="rounded-full bg-ok/10 px-2 py-0.5 text-xs font-semibold text-ok">Published</span>
                    : r.submitted ? <span className="rounded-full bg-red/10 px-2 py-0.5 text-xs font-semibold text-bad">Needs review</span>
                    : <span className="rounded-full bg-line px-2 py-0.5 text-xs font-semibold text-ink-2">Draft</span>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-ink-3">{formatDate(String(r.updated_at))}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4 + res.listColumns.length} className="px-4 py-10 text-center text-ink-3">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
