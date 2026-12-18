import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="text-sm font-bold text-aura-terracotta">404</p>
      <h1 className="mt-2 text-2xl font-bold text-aura-ink">We couldn&rsquo;t find that page</h1>
      <p className="mt-2 text-aura-muted">The product may have sold out or been removed.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/products" className="rounded-lg bg-aura-emerald px-5 py-3 text-sm font-semibold text-white">
          Browse products
        </Link>
        <Link href="/" className="rounded-lg border border-black/10 px-5 py-3 text-sm font-semibold text-aura-ink">
          Home
        </Link>
      </div>
    </main>
  );
}
