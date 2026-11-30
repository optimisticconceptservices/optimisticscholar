import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin login", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const configured = (process.env.ADMIN_PASSWORD?.length ?? 0) >= 12 && (process.env.SESSION_SECRET?.length ?? 0) >= 32;
  if (configured && (await isAdmin())) redirect("/admin");
  return (
    <main className="grid min-h-screen place-items-center bg-soft px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-8 shadow-[var(--shadow-pop)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Optimistic Scholar" width={672} height={137} className="h-10 w-auto" />
        <h1 className="mt-4 text-2xl">Admin sign in</h1>
        <p className="mt-1 text-sm text-ink-2">Optimistic Scholar content manager</p>
        {configured ? <LoginForm /> : (
          <p className="mt-6 rounded-xl bg-red/10 p-4 text-sm text-bad">
            The admin isn&apos;t set up yet. Set <code>ADMIN_PASSWORD</code> (12+ characters) and <code>SESSION_SECRET</code> (32+ characters) in your environment, then restart.
          </p>
        )}
      </div>
    </main>
  );
}
