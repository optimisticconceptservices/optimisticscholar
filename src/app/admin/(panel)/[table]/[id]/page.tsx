import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { getResource } from "@/lib/resources";
import { ItemForm } from "../ItemForm";
import { itemStats } from "@/lib/analytics";
import { ReopenNotify } from "./ReopenNotify";
import { SITE_URL } from "@/lib/format";
import { Icon } from "@/components/Icon";

const KIND: Record<string, string> = { opportunities: "opportunity", articles: "article", events: "event" };

/** Last-30-days stats for this item, and (for opportunities) the reopen waiting list. */
async function Insights({ kind, slug, id, deadline }: { kind: string; slug: string; id: number; deadline: string | null }) {
  const [st, waiting] = await Promise.all([
    itemStats(kind, slug, 30),
    kind === "opportunity" ? queryOne<{ n: number }>("SELECT COUNT(*)::int AS n FROM reopen_alerts WHERE opportunity_id = ?", [id]) : null,
  ]);
  const facts: [string, number][] = [["Views", st.views], ["Visitors", st.visitors]];
  if (kind === "article") facts.push(["Reads", st.ev.read ?? 0]);
  if (kind !== "article") facts.push([kind === "event" ? "Register clicks" : "Apply clicks", st.ev.apply ?? 0]);
  facts.push(["Shares", st.ev.share ?? 0]);
  const isOpen = Boolean(deadline && deadline >= new Date().toISOString().slice(0, 10));
  return (
    <section className="mt-5 grid gap-4 rounded-2xl border border-line bg-surface p-5 lg:grid-cols-[auto_1fr] lg:items-start lg:gap-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">Last 30 days</p>
        <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
          {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-ink-3">{k}</dt><dd className="font-serif text-2xl tabular-nums text-navy">{v.toLocaleString()}</dd></div>)}
        </dl>
      </div>
      {kind === "opportunity" && (
        <div className="lg:border-l lg:border-line lg:pl-10">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-3">Reopen alerts</p>
          <ReopenNotify id={id} waiting={Number(waiting?.n ?? 0)} isOpen={isOpen} canEmail={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />
        </div>
      )}
    </section>
  );
}

type Props = { params: Promise<{ table: string; id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { table, id } = await params;
  const res = getResource(table);
  if (!res) notFound();

  let initial: Record<string, string | number | null> = {};
  let itemId: number | null = null;
  if (id === "new") {
    initial = { published: 0, noindex: 0, author: "Optimistic Scholar Editors", organiser: "Optimistic Scholar", verified_on: new Date().toISOString().slice(0, 10) };
  } else {
    itemId = Number(id);
    if (!Number.isInteger(itemId) || itemId < 1) notFound();
    const row = await queryOne<Record<string, string | number | null>>(`SELECT * FROM ${res.key} WHERE id = ?`, [itemId]);
    if (!row) notFound();
    initial = row;
  }

  return (
    <>
      <Link href={`/admin/${res.key}`} className="inline-flex items-center gap-1.5 text-sm text-navy hover:underline"><Icon name="back" size={15} />{res.plural}</Link>
      <h1 className="mt-2 text-3xl">{itemId ? `Edit ${res.singular}` : `New ${res.singular}`}</h1>
      {itemId && KIND[res.key] && <Insights kind={KIND[res.key]!} slug={String(initial.slug)} id={itemId} deadline={initial.deadline as string | null} />}
      <ItemForm res={res} id={itemId} initial={initial} saved={Boolean((await searchParams).saved)} siteUrl={SITE_URL} />
    </>
  );
}
