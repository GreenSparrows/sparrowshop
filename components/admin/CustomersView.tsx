"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, Search } from "lucide-react";
import { inputCls } from "@/components/admin/ui";
import { formatPrice } from "@/data/products";
import type { PublicCustomer } from "@/data/orders";

type Row = PublicCustomer & { orderCount: number; spent: number };

export default function CustomersView() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    fetch("/api/admin/customers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: Row[]) => setRows(d))
      .catch(() => setRows([]));
  }, []);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter((c) => !t || c.name.toLowerCase().includes(t) || c.email.includes(t) || c.phone.includes(t)).sort((a, b) => b.createdAt - a.createdAt);
  }, [rows, q]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-aura-ink">Customers</h1>
        <p className="text-sm text-aura-muted">People who created an account. Guest buyers appear on their orders instead.</p>
      </div>
      <label className="relative block max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aura-muted" />
        <span className="sr-only">Search customers</span>
        <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" />
      </label>
      {!rows ? (
        <div className="grid place-items-center py-16">
          <LoaderCircle className="h-7 w-7 animate-spin text-aura-emerald" />
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-lg bg-white px-5 py-10 text-center text-sm text-aura-muted">{rows.length ? "No customers match." : "No customer accounts yet."}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-black/5 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-aura-line text-left text-xs text-aura-muted">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Customer</th>
                <th className="px-4 py-2.5 font-semibold">Phone</th>
                <th className="px-4 py-2.5 text-right font-semibold">Orders</th>
                <th className="px-4 py-2.5 text-right font-semibold">Spent</th>
                <th className="px-4 py-2.5 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-aura-line">
              {list.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-aura-ink">{c.name}</p>
                    <p className="text-xs text-aura-muted">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 text-aura-ink/80">{c.phone ? `+91 ${c.phone}` : "—"}</td>
                  <td className="px-4 py-3 text-right">{c.orderCount}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatPrice(c.spent)}</td>
                  <td className="px-4 py-3 text-aura-muted">{new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
