import type { Metadata } from "next";
import { ArticleListing } from "@/components/ArticleListing";
import { ARTICLE_SECTIONS } from "@/lib/labels";

export const dynamic = "force-dynamic";

const S = ARTICLE_SECTIONS.knowledge;
type SP = Promise<{ q?: string; sort?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: S.kicker,
    description: S.intro,
    alternates: { canonical: S.path },
    ...(q ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return <ArticleListing section="knowledge" q={sp.q} sort={sp.sort} />;
}
