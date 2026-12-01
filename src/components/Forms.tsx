"use client";

import { useActionState, useEffect, useState } from "react";
import { CONSENT_TEXT } from "@/lib/community";

/** The consent wording (CONSENT_TEXT) with the privacy policy linked. Keep the two identical in meaning. */
function ConsentLine() {
  const [before, after] = CONSENT_TEXT.split("privacy policy");
  return <>{before}<a href="/privacy" className="underline">privacy policy</a>{after}</>;
}
import { sendMessage, submitSuggestion, submitTestimonial, subscribe, subscribeReopen, unsubscribe, type FormState } from "@/app/actions";
import { CONTACT_TOPICS, NEWSLETTER_TOPICS, SUBMISSION_KINDS } from "@/lib/labels";

function Note({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p role="status" className={`mt-3 text-sm font-medium ${state.ok ? "text-ok" : "text-bad"}`}>{state.message}</p>
  );
}

/** Hidden field bots tend to fill in; real visitors never see it. */
function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}

/** Marks this browser as subscribed, so the join pop-up is not shown again. */
export function rememberSubscribed() {
  try { localStorage.setItem("os_subscribed", "1"); } catch { /* private mode */ }
}

export function NewsletterForm({ dark = false, source = "home", button = "Subscribe", compact = false }: {
  dark?: boolean; source?: string; button?: string; compact?: boolean;
}) {
  const [state, action, pending] = useActionState(subscribe, null);
  useEffect(() => { if (state?.ok) rememberSubscribed(); }, [state]);
  if (state?.ok) return <p role="status" className={`font-medium ${dark ? "text-white" : "text-ok"}`}>{state.message}</p>;
  return (
    <form action={action} className="relative">
      <Honeypot />
      <input type="hidden" name="source" value={source} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">Email address</span>
          <input name="email" type="email" required autoComplete="email" placeholder="Your email address" className={`field ${compact ? "h-11" : "h-12"}`} />
        </label>
        <button type="submit" disabled={pending} className={`btn btn-red ${compact ? "h-11" : "h-12"}`}>{pending ? "Joining…" : button}</button>
      </div>
      <p className={`mt-2 text-xs leading-relaxed ${dark ? "text-white/70" : "text-ink-3"}`}>
        <ConsentLine /> Under 18? Please ask a parent or guardian first.
      </p>
      {state && !state.ok && <Note state={state} />}
    </form>
  );
}

export function ContactForm({ defaultTopic = "general" }: { defaultTopic?: string }) {
  const [state, action, pending] = useActionState(sendMessage, null);
  if (state?.ok) {
    return <div role="status" className="rounded-2xl border border-ok/30 bg-ok/5 p-6 font-medium text-ok">{state.message}</div>;
  }
  const v = state?.values ?? {};
  return (
    <form action={action} className="relative space-y-5">
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <label><span className="label">Your name</span><input name="name" defaultValue={v.name} required maxLength={120} autoComplete="name" className="field" /></label>
        <label><span className="label">Email address</span><input name="email" type="email" defaultValue={v.email} required autoComplete="email" className="field" /></label>
      </div>
      <label className="block"><span className="label">What is it about?</span>
        <select name="topic" defaultValue={v.topic ?? (defaultTopic in CONTACT_TOPICS ? defaultTopic : "general")} className="field">
          {Object.entries(CONTACT_TOPICS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <label className="block"><span className="label">Message</span>
        <textarea name="message" defaultValue={v.message} required minLength={10} maxLength={5000} rows={6} className="field" /></label>
      <button type="submit" disabled={pending} className="btn btn-navy">{pending ? "Sending…" : "Send message"}</button>
      <Note state={state} />
    </form>
  );
}

function Done({ state }: { state: NonNullable<FormState> }) {
  return <div role="status" className="rounded-2xl border border-ok/30 bg-ok/5 p-6 font-medium text-ok">{state.message}</div>;
}

/** Full newsletter sign-up with name and topic choices (for the /newsletter page). */
export function NewsletterSignup() {
  const [state, action, pending] = useActionState(subscribe, null);
  useEffect(() => { if (state?.ok) rememberSubscribed(); }, [state]);
  if (state?.ok) return <Done state={state} />;
  return (
    <form action={action} className="relative space-y-5">
      <Honeypot />
      <input type="hidden" name="source" value="newsletter-page" />
      <div className="grid gap-5 sm:grid-cols-2">
        <label><span className="label">First name <span className="font-normal text-ink-3">(optional)</span></span><input name="name" maxLength={80} autoComplete="given-name" className="field" /></label>
        <label><span className="label">Email address</span><input name="email" type="email" required autoComplete="email" className="field" /></label>
      </div>
      <fieldset>
        <legend className="label">What would you like to hear about?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(NEWSLETTER_TOPICS).map(([v, l]) => (
            <label key={v} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 hover:border-navy/40">
              <input type="checkbox" name="interests" value={v} defaultChecked className="h-4 w-4 accent-navy" />{l}
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" disabled={pending} className="btn btn-red">{pending ? "Subscribing…" : "Subscribe for free"}</button>
      <p className="text-xs leading-relaxed text-ink-3"><ConsentLine /> We only use your email for this newsletter. Under 18? Please ask a parent or guardian first.</p>
      <Note state={state} />
    </form>
  );
}

export function UnsubscribeForm() {
  const [state, action, pending] = useActionState(unsubscribe, null);
  if (state?.ok) return <Done state={state} />;
  return (
    <form action={action}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex-1"><span className="sr-only">Email address</span><input name="email" type="email" required placeholder="Your email address" className="field h-11" /></label>
        <button type="submit" disabled={pending} className="btn btn-outline h-11">{pending ? "Removing…" : "Unsubscribe"}</button>
      </div>
      <Note state={state} />
    </form>
  );
}

export function TestimonialForm() {
  const [state, action, pending] = useActionState(submitTestimonial, null);
  const [len, setLen] = useState(0);
  if (state?.ok) return <Done state={state} />;
  const v = state?.values ?? {};
  return (
    <form action={action} className="relative space-y-5">
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <label><span className="label">Your name</span><input name="name" defaultValue={v.name} required maxLength={120} autoComplete="name" className="field" /></label>
        <label><span className="label">Role and country</span><input name="role" defaultValue={v.role} maxLength={120} placeholder="e.g. MSc student, Ghana" className="field" /></label>
      </div>
      <label className="block"><span className="label">Email address <span className="font-normal text-ink-3">(never published)</span></span>
        <input name="email" type="email" defaultValue={v.email} required autoComplete="email" className="field" /></label>
      <label className="block"><span className="label">What did you achieve? <span className="font-normal text-ink-3">(optional)</span></span>
        <input name="achievement" defaultValue={v.achievement} maxLength={120} placeholder="e.g. Won a fully funded master's scholarship, 2026" className="field" /></label>
      <label className="block"><span className="label">Your story</span>
        <textarea name="quote" defaultValue={v.quote} required minLength={30} maxLength={400} rows={5} onChange={(e) => setLen(e.target.value.length)}
          placeholder="How did Optimistic Scholar help you? What did you win, learn or apply for?" className="field" />
        <span className={`mt-1 block text-right text-xs ${len > 360 ? "text-bad" : "text-ink-3"}`}>{len}/400</span>
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 accent-navy" />
        <span>I agree that Optimistic Scholar may publish my name, role and story on this website. I can ask for it to be removed at any time.</span>
      </label>
      <button type="submit" disabled={pending} className="btn btn-navy">{pending ? "Sending…" : "Share my story"}</button>
      <Note state={state} />
    </form>
  );
}

const TITLE_LABEL: Record<string, string> = {
  opportunity: "Name of the opportunity", event: "Name of the event",
  article: "Working title of your article", organisation: "Name of your university or organisation",
};

export function SuggestForm({ defaultKind = "opportunity" }: { defaultKind?: string }) {
  const [state, action, pending] = useActionState(submitSuggestion, null);
  const v = state?.values ?? {};
  const [kind, setKind] = useState(v.kind ?? (defaultKind in SUBMISSION_KINDS ? defaultKind : "opportunity"));
  if (state?.ok) return <Done state={state} />;
  const needsLink = kind === "opportunity" || kind === "event";
  return (
    <form action={action} className="relative space-y-5">
      <Honeypot />
      <fieldset>
        <legend className="label">What are you suggesting?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(SUBMISSION_KINDS).map(([k, l]) => (
            <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${kind === k ? "border-navy bg-soft font-medium text-navy" : "border-line hover:border-navy/40"}`}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="accent-navy" />{l}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block"><span className="label">{TITLE_LABEL[kind] ?? "Title"}</span><input name="title" defaultValue={v.title} required maxLength={200} className="field" /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label><span className="label">{kind === "article" ? "Your institution (optional)" : "Organisation / provider"}</span><input name="organisation" defaultValue={v.organisation} maxLength={200} className="field" /></label>
        <label><span className="label">Country</span><input name="country" defaultValue={v.country} maxLength={200} className="field" /></label>
        <label className={needsLink ? "" : "sm:col-span-2"}><span className="label">{needsLink ? "Official link" : "Website (optional)"}</span>
          <input name="url" type="url" defaultValue={v.url} required={needsLink} maxLength={500} placeholder="https://" className="field" /></label>
        {needsLink && <label><span className="label">{kind === "event" ? "Event date" : "Deadline"} <span className="font-normal text-ink-3">(if any)</span></span><input name="deadline" type="date" defaultValue={v.deadline} className="field" /></label>}
      </div>
      <label className="block"><span className="label">{kind === "article" ? "Outline: what will readers learn?" : "Details"}</span>
        <textarea name="details" defaultValue={v.details} required minLength={20} maxLength={5000} rows={6} className="field"
          placeholder={kind === "opportunity" ? "Who can apply, what it covers, how to apply…" : kind === "organisation" ? "What you offer students and researchers, and how you would like to be featured…" : ""} /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label><span className="label">Your name</span><input name="name" defaultValue={v.name} required maxLength={120} autoComplete="name" className="field" /></label>
        <label><span className="label">Your email</span><input name="email" type="email" defaultValue={v.email} required autoComplete="email" className="field" /></label>
      </div>
      <p className="text-xs text-ink-3">Listings are free. We verify every submission against its official source before publishing, and may edit for clarity.</p>
      <button type="submit" disabled={pending} className="btn btn-red">{pending ? "Sending…" : "Send suggestion"}</button>
      <Note state={state} />
    </form>
  );
}

/** "Email me when it reopens" form for a closed opportunity. */
export function ReopenAlertForm({ opportunityId }: { opportunityId: number }) {
  const [state, action, pending] = useActionState(subscribeReopen.bind(null, opportunityId), null);
  if (state?.ok) return <p role="status" className="rounded-xl bg-ok/10 p-3 text-sm font-medium text-ok">{state.message}</p>;
  return (
    <form action={action} className="relative space-y-3">
      <Honeypot />
      <label className="block"><span className="sr-only">Email address</span>
        <input name="email" type="email" required autoComplete="email" placeholder="Your email address" className="field h-11" /></label>
      <label className="flex items-start gap-2.5 text-sm text-ink-2">
        <input type="checkbox" name="newsletter" className="mt-0.5 h-4 w-4 shrink-0 accent-navy" />
        Also send me the free newsletter with other open opportunities
      </label>
      <button type="submit" disabled={pending} className="btn btn-navy w-full" data-track="reminder" data-track-value="email">{pending ? "Saving…" : "Email me when it reopens"}</button>
      <p className="text-xs leading-relaxed text-ink-3">We email you once when it reopens, then delete your address. See our <a href="/privacy" className="underline">privacy policy</a>.</p>
      <Note state={state} />
    </form>
  );
}
