"use client";

import { useActionState } from "react";
import { saveRedirect, type RedirectState } from "../../actions";

/** Add a redirect; also used inline (prefilled) for each broken link. */
export function RedirectForm({ from = "", compact = false }: { from?: string; compact?: boolean }) {
  const [state, action, pending] = useActionState<RedirectState, FormData>(saveRedirect, null);
  return (
    <form action={action} className={compact ? "flex flex-wrap items-center gap-2" : "grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"}>
      {compact ? <input type="hidden" name="from" value={from} /> : (
        <label><span className="label">From (old address)</span><input name="from" required defaultValue={from} placeholder="/2024/05/old-post-name" className="field" /></label>
      )}
      <label className={compact ? "flex-1" : ""}>
        {!compact && <span className="label">To (new page)</span>}
        <input name="to" required placeholder={compact ? "Redirect to, e.g. /scholarships" : "/articles/new-post or https://…"} className={`field ${compact ? "h-9 py-1 text-sm" : ""}`} />
      </label>
      <button disabled={pending} className={`btn btn-navy ${compact ? "btn-sm h-9" : ""}`}>{pending ? "Saving…" : compact ? "Redirect" : "Add redirect"}</button>
      {state && <p role="status" className={`w-full text-sm font-medium ${state.ok ? "text-ok" : "text-bad"}`}>{state.message}</p>}
    </form>
  );
}
