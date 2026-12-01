"use client";

import { useActionState } from "react";
import { clearReopenAlerts, notifyReopen, type NotifyState } from "../../../actions";

/** Notify / download / clear controls for people waiting on a reopened opportunity. */
export function ReopenNotify({ id, waiting, isOpen, canEmail }: { id: number; waiting: number; isOpen: boolean; canEmail: boolean }) {
  const [state, action, pending] = useActionState<NotifyState>(notifyReopen.bind(null, id), null);
  if (!waiting) return <p className="text-sm text-ink-3">Nobody is waiting for this opportunity to reopen.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink">
        <strong>{waiting} {waiting === 1 ? "person is" : "people are"} waiting</strong> for this to reopen.
        {isOpen ? " It has a future deadline, so you can tell them now." : " Give it a new future deadline and save, then notify them."}
      </p>
      <div className="flex flex-wrap gap-2">
        {canEmail && (
          <form action={action}>
            <button disabled={pending || !isOpen} className="btn btn-red btn-sm">{pending ? "Sending…" : `Email ${waiting} ${waiting === 1 ? "person" : "people"} now`}</button>
          </form>
        )}
        <a href={`/admin/reopen/${id}/export`} className="btn btn-outline btn-sm">Download list (CSV)</a>
        <form action={clearReopenAlerts.bind(null, id)}>
          <button className="btn btn-sm text-bad hover:bg-red/10"
            onClick={(e) => { if (!confirm("Delete this waiting list? Do this after you have emailed everyone yourself.")) e.preventDefault(); }}>
            Clear list
          </button>
        </form>
      </div>
      {!canEmail && <p className="text-xs text-ink-3">To send emails from here, add RESEND_API_KEY and EMAIL_FROM in Vercel. Until then, download the list, email people from your own tool, then clear it.</p>}
      {state && <p role="status" className={`text-sm font-medium ${state.ok ? "text-ok" : "text-bad"}`}>{state.message}</p>}
    </div>
  );
}
