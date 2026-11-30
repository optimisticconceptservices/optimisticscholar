import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { getResource } from "@/lib/resources";
import { ItemForm } from "../ItemForm";
import { SITE_URL } from "@/lib/format";
import { Icon } from "@/components/Icon";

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
      <ItemForm res={res} id={itemId} initial={initial} saved={Boolean((await searchParams).saved)} siteUrl={SITE_URL} />
    </>
  );
}
