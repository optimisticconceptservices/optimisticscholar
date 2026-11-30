"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block">
        <span className="label">Password</span>
        <input name="password" type="password" required autoComplete="current-password" autoFocus className="field" />
      </label>
      {state?.error && <p role="alert" className="text-sm font-medium text-bad">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-navy w-full">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
