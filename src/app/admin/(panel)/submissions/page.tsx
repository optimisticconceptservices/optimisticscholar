import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { SUBMISSION_KINDS, label } from "@/lib/labels";
import { formatDate, formatDateTime } from "@/lib/format";
import { deleteSubmission, draftFromSubmission, markSubmission } from "../../actions";

interface Submission {
  id: number; kind: string; title: string; organisation: string; url: string; country: string; deadline: string | null;
  details: string; name: string; email: string; status: string; created_at: string;
}

export default async function SubmissionsPage() {
  await requireAdmin();
  const rows = await query<Submission>("SELECT * FROM submissions ORDER BY status = 'done', created_at DESC LIMIT 300");
  return (
    <>
      <h1 className="text-3xl">Submissions</h1>
      <p className="mt-1 text-sm text-ink-2">Suggestions sent through the <a href="/submit" target="_blank" className="underline">Suggest</a> page. Verify against the official link, then create a draft to edit and publish.</p>
      <ul className="mt-6 space-y-3">
        {rows.map((s) => (
          <li key={s.id} className={`rounded-2xl border bg-surface p-5 ${s.status === "done" ? "border-line opacity-70" : "border-navy/40 shadow-[var(--shadow-card)]"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-red">{label(SUBMISSION_KINDS, s.kind)}</p>
                <p className="mt-1 text-lg font-semibold text-ink">{s.title}</p>
                <p className="text-sm text-ink-2">{[s.organisation, s.country, s.deadline && `Deadline ${formatDate(s.deadline)}`].filter(Boolean).join(" · ")}</p>
                {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-sm text-navy underline">{s.url}</a>}
              </div>
              <div className="flex flex-wrap gap-2">
                {(s.kind === "opportunity" || s.kind === "event" || s.kind === "article") && s.status !== "done" && (
                  <form action={draftFromSubmission.bind(null, s.id)}><button className="btn btn-navy btn-sm">Create draft</button></form>
                )}
                <form action={markSubmission.bind(null, s.id, s.status === "done" ? "new" : "done")}><button className="btn btn-outline btn-sm">{s.status === "done" ? "Reopen" : "Mark done"}</button></form>
                <form action={deleteSubmission.bind(null, s.id)}><button className="btn btn-sm text-bad hover:bg-red/10">Delete</button></form>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-ink-2">{s.details}</p>
            <p className="mt-3 text-xs text-ink-3">From {s.name} · <a href={`mailto:${s.email}`} className="underline">{s.email}</a> · {formatDateTime(s.created_at.replace(" ", "T"))} UTC</p>
          </li>
        ))}
        {!rows.length && <li className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-3">No submissions yet.</li>}
      </ul>
    </>
  );
}
