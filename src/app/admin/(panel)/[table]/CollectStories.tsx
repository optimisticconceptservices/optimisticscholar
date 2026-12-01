"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

/** Shareable link + ready-made message for asking people for their stories. */
export function CollectStories({ siteUrl, waiting }: { siteUrl: string; waiting: number }) {
  const link = `${siteUrl.replace(/\/$/, "")}/share-your-story`;
  const message = `Hi! Has Optimistic Scholar helped you find a scholarship, grant, job or useful guide? We'd love to hear your story. It takes two minutes and could encourage someone else to apply:\n\n${link}\n\nThank you!`;
  const [copied, setCopied] = useState("");
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(""), 2000); } catch { setCopied("Press Ctrl+C to copy"); }
  };
  return (
    <section className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-sans text-lg font-semibold text-ink">Collect stories</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            Send this link to scholarship winners, newsletter readers or your social channels every few months. New stories arrive here marked
            <span className="mx-1 rounded-full bg-red/10 px-2 py-0.5 text-xs font-semibold text-bad">Needs review</span>and only go live when you publish them.
          </p>
        </div>
        {waiting > 0 && <span className="rounded-full bg-red px-3 py-1 text-xs font-semibold text-white">{waiting} waiting for review</span>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-line bg-muted px-3 py-2 text-sm">{link}</code>
        <button type="button" onClick={() => copy(link, "Link copied")} className="btn btn-navy btn-sm"><Icon name="link" size={16} />Copy link</button>
        <button type="button" onClick={() => copy(message, "Message copied")} className="btn btn-outline btn-sm">Copy message</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm"><Icon name="whatsapp" size={16} weight="fill" />WhatsApp</a>
        <a href={`mailto:?subject=${encodeURIComponent("Would you share your story?")}&body=${encodeURIComponent(message)}`} className="btn btn-outline btn-sm"><Icon name="mail" size={16} />Email</a>
        <a href="/share-your-story" target="_blank" className="btn btn-sm text-navy hover:bg-soft">Preview form <Icon name="external" size={14} /></a>
      </div>
      <p role="status" aria-live="polite" className="mt-2 h-5 text-sm font-medium text-ok">{copied}</p>
    </section>
  );
}
