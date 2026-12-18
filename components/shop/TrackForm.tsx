"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, Package } from "lucide-react";

export default function TrackForm() {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch("/api/orders/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, phone }) }).catch(() => null);
    const d = (await r?.json().catch(() => ({}))) as { url?: string; error?: string } | undefined;
    if (r?.ok && d?.url) return router.push(d.url);
    setBusy(false);
    setError(d?.error || "Couldn't reach the store. Please try again.");
  };

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-aura-sage text-aura-emerald">
        <Package className="h-7 w-7" />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-aura-ink">Track your order</h1>
      <p className="mt-1 text-sm text-aura-muted">Enter the order number from your confirmation and the mobile number used for the order.</p>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border border-aura-line bg-white p-5">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-aura-ink">Order number</span>
          <input
            value={orderId}
            onChange={(e) => setOrderId(e.target.value.toUpperCase())}
            placeholder="AU241204-XXXXX"
            autoCapitalize="characters"
            className="h-12 w-full rounded-lg border border-black/15 px-3 font-mono text-[16px] uppercase outline-none focus:border-aura-emerald"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-aura-ink">Mobile number</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, ""))}
            inputMode="tel"
            autoComplete="tel"
            placeholder="10-digit mobile"
            className="h-12 w-full rounded-lg border border-black/15 px-3 text-[16px] outline-none focus:border-aura-emerald"
          />
        </label>
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        <button disabled={busy || !orderId || !phone} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-aura-terracotta font-bold text-white disabled:opacity-50">
          {busy && <LoaderCircle className="h-4 w-4 animate-spin" />} Find my order
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-aura-muted">
        Have an account?{" "}
        <Link href="/account" className="font-semibold text-aura-emerald hover:underline">
          See all your orders
        </Link>
      </p>
    </main>
  );
}
