import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-red">404</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">We couldn&apos;t find that page</h1>
        <p className="mt-4 text-lg text-ink-2">It may have moved, or the opportunity may have been removed.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/opportunities" className="btn btn-red">Browse opportunities</Link>
          <Link href="/" className="btn btn-outline">Go home</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
