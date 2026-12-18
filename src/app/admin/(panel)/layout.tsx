import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { logout } from "../actions";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const badges = await queryOne<{ unread: number; subs: number; stories: number }>(`SELECT
    (SELECT COUNT(*)::int FROM messages WHERE is_read = 0) AS unread,
    (SELECT COUNT(*)::int FROM submissions WHERE status = 'new') AS subs,
    (SELECT COUNT(*)::int FROM testimonials WHERE submitted = 1 AND published = 0) AS stories`);
  const NAV: [string, string, number?][] = [
    ["/admin", "Dashboard"],
    ["/admin/analytics", "Analytics"],
    ["/admin/opportunities", "Opportunities"],
    ["/admin/articles", "Articles"],
    ["/admin/events", "Events"],
    ["/admin/testimonials", "Testimonials", Number(badges?.stories ?? 0)],
    ["/admin/submissions", "Submissions", Number(badges?.subs ?? 0)],
    ["/admin/messages", "Messages", Number(badges?.unread ?? 0)],
    ["/admin/subscribers", "Subscribers"],
    ["/admin/newsletter", "Newsletter"],
    ["/admin/redirects", "Redirects"],
  ];
  return (
    <div className="min-h-screen bg-soft md:grid md:grid-cols-[230px_1fr]">
      <aside className="bg-navy-dark text-white/80 md:sticky md:top-0 md:h-screen">
        <div className="flex items-center justify-between px-5 py-5 md:block">
          <Link href="/admin" className="font-serif text-lg text-white">Optimistic Scholar<span className="block font-sans text-xs uppercase tracking-[0.18em] text-white/60">Admin</span></Link>
        </div>
        <nav aria-label="Admin" className="overflow-x-auto px-3 pb-3 md:pb-0">
          <ul className="flex gap-1 md:flex-col">
            {NAV.map(([href, text, badge]) => (
              <li key={href}>
                <Link href={href} className="flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-white/10 hover:text-white">
                  {text}{badge ? <span className="rounded-full bg-red px-2 text-xs font-semibold text-white">{badge}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex gap-1 px-3 pb-3 md:block md:space-y-1 md:pt-6">
          <a href="/" target="_blank" className="block rounded-lg px-3 py-2 text-sm hover:bg-white/10 hover:text-white">View site <Icon name="external" size={14} className="inline" /></a>
          <form action={logout}><button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10 hover:text-white">Sign out</button></form>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
