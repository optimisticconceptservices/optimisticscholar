import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { ArticleListing } from "@/components/ArticleListing";
import { sectionForCategory } from "@/lib/labels";

export const dynamic = "force-dynamic";

type SP = Promise<{ category?: string; q?: string; sort?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: "Guides & Research",
    description: "Everything Optimistic Scholar publishes on applying for scholarships, doing research and building an academic career.",
    alternates: { canonical: "/articles" },
    // Search result pages are useful to people but thin for Google.
    ...(q ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ArticlesPage({ searchParams }: { searchParams: SP }) {
  const { category, q, sort } = await searchParams;
  // Old links like /articles?category=research now live at /research.
  if (category) {
    const s = sectionForCategory(category);
    permanentRedirect(q ? `${s.path}?q=${encodeURIComponent(q)}` : s.path);
  }
  return <ArticleListing q={q} sort={sort} />;
}
