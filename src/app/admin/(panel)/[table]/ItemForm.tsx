"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { Field, Resource } from "@/lib/resources";
import { Markdown } from "@/components/Markdown";
import { deleteItem, saveItem, type SaveState } from "../../actions";
import { SeoPanel } from "./SeoPanel";
import { Icon } from "@/components/Icon";

type Values = Record<string, string | number | null>;

export function ItemForm({ res, id, initial, saved, siteUrl }: { res: Resource; id: number | null; initial: Values; saved?: boolean; siteUrl: string }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveItem.bind(null, res.key, id), null);
  const errs = state?.fieldErrors ?? {};
  const values: Values = state?.values ?? initial;
  const [live, setLive] = useState<Values>(values);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const main = res.fields.filter((f) => f.group !== "seo");
  const seo = res.fields.filter((f) => f.group === "seo");

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const onInput = () => {
    if (!formRef.current) return;
    const fd = new FormData(formRef.current);
    const next: Values = {};
    for (const f of res.fields) next[f.name] = f.type === "checkbox" ? (fd.get(f.name) ? 1 : 0) : String(fd.get(f.name) ?? "");
    setLive(next);
    setDirty(true);
  };

  return (
    <form ref={formRef} action={action} onInput={onInput} onSubmit={() => setDirty(false)} className="mt-6" noValidate>
      {saved && !state && <p role="status" className="mb-5 rounded-xl bg-ok/10 px-4 py-3 text-sm font-medium text-ok">Saved.</p>}
      {state?.error && <p role="alert" className="mb-5 rounded-xl bg-red/10 px-4 py-3 text-sm font-medium text-bad">{state.error}</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <div className="grid gap-5 rounded-2xl border border-line bg-surface p-6 sm:grid-cols-2">
            {main.map((f) => f.type === "markdown"
              ? <MarkdownEditor key={f.name} f={f} value={values[f.name]} error={errs[f.name]} onChange={onInput} />
              : <FieldInput key={f.name} f={f} value={values[f.name]} error={errs[f.name]} />)}
          </div>
        </div>

        {seo.length > 0 && (
          <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
            <SeoPanel res={res} live={live} siteUrl={siteUrl} />
            <div className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
              <p className="font-semibold text-navy">Search &amp; sharing settings</p>
              {seo.map((f) => <FieldInput key={f.name} f={f} value={values[f.name]} error={errs[f.name]} />)}
            </div>
          </aside>
        )}
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-line bg-soft/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className="btn btn-navy">{pending ? "Saving…" : "Save"}</button>
        {id && initial.published && res.publicPath ? <a href={`${res.publicPath}/${initial.slug}`} target="_blank" className="btn btn-outline">View on site <Icon name="external" size={16} /></a> : null}
        {dirty && <span className="text-sm text-ink-3">Unsaved changes</span>}
        {id && (
          <button type="submit" formAction={deleteItem.bind(null, res.key, id)} formNoValidate
            onClick={(e) => { if (!confirm(`Delete this ${res.singular}? This cannot be undone.`)) e.preventDefault(); else setDirty(false); }}
            className="btn ml-auto text-bad hover:bg-red/10">Delete</button>
        )}
      </div>
    </form>
  );
}

/* ── Writing panel ─────────────────────────────────────────── */

const TOOLS: { label: string; title: string; wrap?: [string, string]; line?: string; insert?: string }[] = [
  { label: "H2", title: "Section heading", line: "## " },
  { label: "H3", title: "Sub-heading", line: "### " },
  { label: "B", title: "Bold", wrap: ["**", "**"] },
  { label: "I", title: "Italic", wrap: ["*", "*"] },
  { label: "Link", title: "Link", wrap: ["[", "](https://)"] },
  { label: "Image", title: "Image (paste an https:// image link)", insert: "\n![Describe the image](https://)\n" },
  { label: "Bullets", title: "Bullet list", line: "- " },
  { label: "1. List", title: "Numbered list", line: "1. " },
  { label: "Quote", title: "Highlighted note", line: "> " },
  { label: "—", title: "Divider", insert: "\n---\n" },
];

function MarkdownEditor({ f, value, error, onChange }: { f: Field; value: string | number | null | undefined; error?: string; onChange: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [text, setText] = useState(value == null ? "" : String(value));
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const apply = (t: (typeof TOOLS)[number]) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value: v } = el;
    const sel = v.slice(s, e);
    if (t.wrap) el.setRangeText(t.wrap[0] + (sel || t.title.toLowerCase()) + t.wrap[1], s, e, "select");
    else if (t.line) {
      const lineStart = v.lastIndexOf("\n", s - 1) + 1;
      const block = v.slice(lineStart, e).split("\n").map((l) => t.line + l.replace(/^(#{2,3}\s|[-*]\s|\d+\.\s|>\s)/, "")).join("\n");
      el.setRangeText(block, lineStart, e, "end");
    } else if (t.insert) el.setRangeText(t.insert, s, e, "end");
    el.focus();
    setText(el.value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  };

  return (
    <div className="sm:col-span-2">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
        <label htmlFor={`f-${f.name}`} className="label mb-0">{f.label}{f.required && <span className="text-red"> *</span>}</label>
        <div role="tablist" className="flex rounded-full border border-line p-0.5 text-sm">
          {(["write", "preview"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1 capitalize ${tab === t ? "bg-navy text-white" : "text-ink-2 hover:text-navy"}`}>{t}</button>
          ))}
        </div>
      </div>
      <div className={tab === "write" ? "" : "hidden"}>
        <div className="flex flex-wrap gap-1 rounded-t-xl border border-b-0 border-line bg-soft p-1.5">
          {TOOLS.map((t) => (
            <button key={t.label} type="button" title={t.title} onClick={() => apply(t)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold text-navy hover:bg-surface ${t.label === "I" ? "italic" : ""}`}>{t.label}</button>
          ))}
        </div>
        <textarea ref={ref} id={`f-${f.name}`} name={f.name} value={text} maxLength={f.max} rows={22}
          onChange={(e) => { setText(e.target.value); onChange(); }} aria-invalid={error ? true : undefined}
          className="field rounded-t-none font-mono text-sm leading-relaxed" />
      </div>
      {tab === "preview" && (
        <div className="min-h-[24rem] rounded-xl border border-line bg-surface p-6">
          {text.trim() ? <Markdown source={text} /> : <p className="text-ink-3">Nothing to preview yet.</p>}
          {/* Keep the value in the form while previewing. */}
        </div>
      )}
      <div className="mt-1 flex justify-between gap-3 text-xs">
        <span>{error && <span className="font-medium text-bad">{error} </span>}<span className="text-ink-3">{f.help}</span></span>
        <span className="whitespace-nowrap text-ink-3">{words.toLocaleString()} words · {Math.max(1, Math.round(words / 220))} min read</span>
      </div>
    </div>
  );
}

/* ── Other fields ──────────────────────────────────────────── */

function FieldInput({ f, value, error }: { f: Field; value: string | number | null | undefined; error?: string }) {
  const v = value == null ? "" : String(value);
  const id = `f-${f.name}`;
  const describedBy = [f.help && `${id}-help`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  const common = { id, name: f.name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };
  const [length, setLength] = useState(v.length);

  if (f.type === "checkbox") {
    return (
      <label className="flex items-center gap-3 sm:col-span-2">
        <input type="checkbox" {...common} defaultChecked={Boolean(value)} className="h-5 w-5 accent-navy" />
        <span className="font-medium">{f.label}</span>
      </label>
    );
  }

  let input;
  if (f.type === "select") {
    input = (
      <select {...common} defaultValue={v || Object.keys(f.options ?? {})[0]} className="field">
        {Object.entries(f.options ?? {}).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
    );
  } else if (f.type === "textarea") {
    input = (
      <textarea {...common} defaultValue={v} rows={3} maxLength={f.max}
        onChange={(e) => setLength(e.target.value.length)} className="field" />
    );
  } else {
    const type = ({ date: "date", datetime: "datetime-local", url: "url", text: "text" } as Record<string, string>)[f.type] ?? "text";
    input = <input type={type} {...common} defaultValue={v} maxLength={f.max} onChange={(e) => setLength(e.target.value.length)}
      placeholder={f.name === "slug" ? "created from the title" : undefined} className="field" />;
  }

  const showCount = f.max && (f.type === "textarea" || f.group === "seo");
  return (
    <div className={f.half ? "" : "sm:col-span-2"}>
      <label htmlFor={id} className="label">{f.label}{f.required && <span className="text-red"> *</span>}</label>
      {input}
      <div className="mt-1 flex justify-between gap-3 text-xs">
        <span>
          {error && <span id={`${id}-err`} className="font-medium text-bad">{error} </span>}
          {f.help && <span id={`${id}-help`} className="text-ink-3">{f.help}</span>}
        </span>
        {showCount && <span className={length > f.max! * 0.9 ? "text-bad" : "text-ink-3"}>{length}/{f.max}</span>}
      </div>
    </div>
  );
}

