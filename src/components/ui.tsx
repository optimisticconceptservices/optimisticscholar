import Link from "next/link";
import type { ReactNode } from "react";
import type { Opportunity } from "@/lib/data";
import { deadlineStatus, deadlineText } from "@/lib/format";
import { FUNDING, LEVELS, OPPORTUNITY_TYPES, label } from "@/lib/labels";

export function Container({ children, className = "", ...rest }: { children: ReactNode; className?: string } & Omit<React.HTMLAttributes<HTMLDivElement>, "className" | "children"> & { [k: `data-${string}`]: string | number | undefined }) {
  return <div className={`mx-auto max-w-7xl px-4 sm:px-8 ${className}`} {...rest}>{children}</div>;
}

export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-navy">
      <span aria-hidden className="h-px w-8 bg-red" />{children}
    </p>
  );
}

export function PageHeader({ kicker, title, intro, crumbs }: { kicker?: string; title: string; intro?: string; crumbs?: { href: string; label: string }[] }) {
  return (
    <section className="border-b border-line bg-soft">
      <Container className="py-12 sm:py-16">
        {crumbs && <Breadcrumbs items={crumbs} />}
        {kicker && <Kicker>{kicker}</Kicker>}
        <h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{intro}</p>}
      </Container>
    </section>
  );
}

export function Breadcrumbs({ items }: { items: { href: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-3">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li><Link href="/" className="hover:text-navy hover:underline">Home</Link></li>
        {items.map((c) => (
          <li key={c.href} className="flex items-center gap-1.5"><span aria-hidden>/</span>
            <Link href={c.href} className="hover:text-navy hover:underline">{c.label}</Link></li>
        ))}
      </ol>
    </nav>
  );
}

export function SectionHeading({ title, kicker, action }: { title: string; kicker?: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {kicker && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-red">{kicker}</p>}
        <h2 className="border-l-4 border-red pl-3 text-3xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-muted px-6 py-12 text-center">
      <p className="font-serif text-xl text-navy">{title}</p>
      {body && <p className="mt-2 text-ink-2">{body}</p>}
    </div>
  );
}

// Traffic-light colours: green = open (apply now), amber = closing within 14 days, red = closed.
// Each badge also says it in words and carries a dot, so colour is never the only signal.
const STATUS_STYLE = {
  open: ["Open", "bg-ok/12 text-ok", "bg-ok"],
  rolling: ["Open · rolling", "bg-ok/12 text-ok", "bg-ok"],
  closing: ["Closing soon", "bg-warn/15 text-warn", "bg-warn"],
  closed: ["Closed", "bg-bad/10 text-bad", "bg-bad"],
} as const;

export function StatusBadge({ deadline }: { deadline: string | null }) {
  const [text, cls, dot] = STATUS_STYLE[deadlineStatus(deadline)];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dot}`} />{text}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-md bg-soft px-2 py-1 text-xs font-medium text-navy">{children}</span>;
}

export function OpportunityCard({ o }: { o: Opportunity }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] transition-colors hover:border-navy/30">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/opportunities/${o.slug}/graphic/card`} alt="" width={960} height={540} loading="lazy" decoding="async" className="aspect-[16/9] w-full border-b border-line bg-[#0a1c5c] object-cover" />
      <div className="flex flex-1 flex-col p-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge deadline={o.deadline} />
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{label(OPPORTUNITY_TYPES, o.type)}</span>
      </div>
      <h3 className="mt-3 text-xl leading-snug">
        <Link href={`/opportunities/${o.slug}`} className="after:absolute after:inset-0 after:content-[''] focus:outline-none">{o.title}</Link>
      </h3>
      <p className="mt-1 text-sm text-ink-2">{[o.provider, o.country].filter(Boolean).join(" · ")}</p>
      <p className="mt-3 line-clamp-2 text-[0.95rem] text-ink-2">{o.summary}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <Tag>{label(FUNDING, o.funding)}</Tag>
        {o.level !== "any" && <Tag>{label(LEVELS, o.level)}</Tag>}
      </div>
      <p className="mt-auto pt-5 text-sm font-medium text-ink">
        <span className="text-ink-3">Deadline: </span>{deadlineText(o.deadline)}
      </p>
      </div>
    </article>
  );
}
