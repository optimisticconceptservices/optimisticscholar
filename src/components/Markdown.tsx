import type { ReactNode } from "react";

/**
 * Small, safe Markdown renderer. Builds React elements (never raw HTML), so
 * nothing typed in the admin can inject scripts.
 * Supports: ## / ### headings, paragraphs, - and 1. lists, > quotes,
 * **bold**, *italic*, [links](https://…), ![images](https://… or /images/…) on their own line, --- dividers,
 * | tables | and - [ ] checklists. Quotes keep their line breaks (useful for email templates).
 */
export function Markdown({ source }: { source: string }) {
  const blocks: ReactNode[] = [];
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) { i++; continue; }

    const h = /^(#{2,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1]!.length;
      const text = h[2]!;
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      blocks.push(level === 2 ? <h2 key={key++} id={id}>{inline(text)}</h2> : <h3 key={key++} id={id}>{inline(text)}</h3>);
      i++; continue;
    }

    const img = /^!\[([^\]]*)\]\((https:\/\/[^)\s]+|\/(?:images|wp-content)\/[^)\s]+)\)\s*$/.exec(line.trim());
    if (img) {
      blocks.push(
        <figure key={key++}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img[2]} alt={img[1]} loading="lazy" className="w-full rounded-xl border border-line" />
          {img[1] && <figcaption className="mt-2 text-center text-sm text-ink-3">{img[1]}</figcaption>}
        </figure>,
      );
      i++; continue;
    }

    // Tables: | a | b | rows, with a |---|---| line under the header.
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1]!)) {
      const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]!)) rows.push(cells(lines[i++]!));
      blocks.push(
        <div key={key++} className="table-wrap">
          <table>
            <thead><tr>{head.map((h, n) => <th key={n} scope="col">{inline(h)}</th>)}</tr></thead>
            <tbody>{rows.map((r, n) => <tr key={n}>{head.map((_, c) => <td key={c}>{inline(r[c] ?? "")}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { blocks.push(<hr key={key++} className="border-line" />); i++; continue; }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]!)) items.push(lines[i++]!.replace(/^\s*[-*]\s+/, ""));
      const check = items.every((t) => /^\[[ xX]\]\s/.test(t));
      blocks.push(check
        ? <ul key={key++} className="checklist">{items.map((t, n) => {
            const done = /^\[[xX]\]/.test(t);
            return <li key={n}><span aria-hidden className="checkbox">{done ? "☑" : "☐"}</span>{done ? <span className="sr-only">Done: </span> : null}{inline(t.replace(/^\[[ xX]\]\s+/, ""))}</li>;
          })}</ul>
        : <ul key={key++}>{items.map((t, n) => <li key={n}>{inline(t)}</li>)}</ul>);
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i]!)) items.push(lines[i++]!.replace(/^\s*\d+[.)]\s+/, ""));
      blocks.push(<ol key={key++}>{items.map((t, n) => <li key={n}>{inline(t)}</li>)}</ol>);
      continue;
    }

    if (line.startsWith(">")) {
      const parts: string[] = [];
      while (i < lines.length && lines[i]!.startsWith(">")) parts.push(lines[i++]!.replace(/^>\s?/, ""));
      // Blank "> " lines separate paragraphs; other line breaks are kept.
      const paras = parts.join("\n").split(/\n\s*\n/).filter((x) => x.trim());
      blocks.push(<blockquote key={key++}>{paras.map((para, n) => (
        <p key={n}>{para.split("\n").map((ln, j) => <span key={j}>{j > 0 && <br />}{inline(ln)}</span>)}</p>
      ))}</blockquote>);
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && lines[i]!.trim() && !/^(#{2,4}\s|>|\s*[-*]\s|\s*\d+[.)]\s|!\[|\s*-{3,}\s*$|\s*\|)/.test(lines[i]!)) para.push(lines[i++]!);
    if (!para.length) { i++; continue; }
    blocks.push(<p key={key++}>{inline(para.join(" "))}</p>);
  }

  return <div className="prose-os">{blocks}</div>;
}

const SAFE_URL = /^(https?:\/\/|mailto:|\/)/i;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={k++}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={k++}>{m[2]}</em>);
    else if (m[3] && m[4]) {
      const href = m[4];
      if (SAFE_URL.test(href)) {
        const external = /^https?:/i.test(href);
        out.push(<a key={k++} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{m[3]}</a>);
      } else out.push(m[3]);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
