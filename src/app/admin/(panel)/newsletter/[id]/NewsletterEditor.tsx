"use client";

import { useActionState } from "react";
import { deleteNewsletter, newsletterAction, type NewsletterState } from "../../../newsletter-actions";
import { NEWSLETTER_TOPICS } from "@/lib/labels";

type N = { id: number; subject: string; preheader: string; body: string; audience: string; status: string; sent_count: number };

export function NewsletterEditor({ n, counts, canEmail }: { n: N; counts: Record<string, number>; canEmail: boolean }) {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(newsletterAction.bind(null, n.id), null);
  const locked = n.status !== "draft";
  return (
    <div>
      <form action={action} className="space-y-5">
        <fieldset disabled={locked || pending} className="space-y-5">
          <label className="block"><span className="label">Subject line</span>
            <input name="subject" defaultValue={n.subject} required maxLength={150} className="field" /></label>
          <label className="block"><span className="label">Preview text (shown after the subject in the inbox)</span>
            <input name="preheader" defaultValue={n.preheader} maxLength={200} className="field" /></label>
          <label className="block"><span className="label">Send to</span>
            <select name="audience" defaultValue={n.audience} className="field">
              <option value="all">Everyone ({counts.all ?? 0})</option>
              {Object.entries(NEWSLETTER_TOPICS).map(([k, v]) => <option key={k} value={k}>Interested in {v} ({counts[k] ?? 0})</option>)}
            </select></label>
          <label className="block"><span className="label">Newsletter</span>
            <textarea name="body" defaultValue={n.body} rows={22} className="field font-mono text-sm" /></label>
          <p className="text-xs text-ink-3">Formatting: <code>## Heading</code>, <code>**bold**</code>, <code>*italic*</code>, <code>- list item</code>, <code>[link text](/opportunities/slug)</code>, <code>![description](https://…image.jpg)</code>. The unsubscribe link is added automatically.</p>
        </fieldset>
        {!locked && (
          <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
            <button name="intent" value="save" className="btn btn-outline btn-sm" disabled={pending}>Save draft</button>
            {canEmail ? (
              <>
                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex-1"><span className="label">Send a test to</span>
                    <input name="test_to" type="email" placeholder="you@example.com" className="field" /></label>
                  <button name="intent" value="test" className="btn btn-navy btn-sm" disabled={pending}>Send test</button>
                </div>
                <div className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                  <label className="flex-1"><span className="label">Type SEND to confirm</span>
                    <input name="confirm" autoComplete="off" className="field" /></label>
                  <button name="intent" value="send" className="btn btn-red btn-sm" disabled={pending}>{pending ? "Working…" : "Send to subscribers"}</button>
                </div>
              </>
            ) : <p className="text-sm text-ink-3">Sending is switched off until RESEND_API_KEY and EMAIL_FROM are added in Vercel. You can still write and save.</p>}
          </div>
        )}
        {locked && <p className="text-sm text-ok">{n.status === "sent" ? `Sent to ${n.sent_count} subscribers.` : "Sending…"}</p>}
        {state && <p role="status" className={`text-sm font-medium ${state.ok ? "text-ok" : "text-bad"}`}>{state.message}</p>}
      </form>
      {!locked && (
        <form action={deleteNewsletter.bind(null, n.id)} className="mt-4">
          <button className="text-sm text-bad hover:underline" onClick={(e) => { if (!confirm("Delete this draft?")) e.preventDefault(); }}>Delete draft</button>
        </form>
      )}
    </div>
  );
}
