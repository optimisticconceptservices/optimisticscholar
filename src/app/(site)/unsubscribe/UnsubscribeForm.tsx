"use client";

import { useActionState } from "react";
import Link from "next/link";
import { unsubscribeAction } from "@/app/actions";

export function UnsubscribeForm({ e, t }: { e: string; t: string }) {
  const [state, action, pending] = useActionState(unsubscribeAction, null);
  if (state?.ok) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-surface p-6" role="status">
        <p className="font-semibold text-ink">{state.message}</p>
        <p className="mt-2 text-ink-2">Changed your mind? You can <Link href="/newsletter" className="font-semibold text-navy underline">join again</Link> at any time.</p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-8">
      <input type="hidden" name="e" value={e} />
      <input type="hidden" name="t" value={t} />
      <button className="btn btn-red" disabled={pending}>{pending ? "Unsubscribing…" : "Unsubscribe"}</button>
      {state && !state.ok && <p className="mt-3 text-sm text-bad" role="alert">{state.message}</p>}
    </form>
  );
}
