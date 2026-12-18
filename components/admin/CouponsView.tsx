"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { clone, useAdmin } from "@/components/admin/AdminContext";
import { useOrders } from "@/components/admin/OrdersView";
import { Button, Field, IconButton, Toggle, inputCls } from "@/components/admin/ui";
import { formatPrice, type Coupon } from "@/data/products";

export default function CouponsView() {
  const { content, update, notify, ask } = useAdmin();
  const { orders } = useOrders();
  const [code, setCode] = useState("");
  const uses = (c: string) => orders?.filter((o) => o.couponCode === c && o.status !== "cancelled" && o.status !== "pending_payment").length ?? 0;
  const saved = (c: string) =>
    orders?.filter((o) => o.couponCode === c && o.status !== "cancelled" && o.status !== "pending_payment").reduce((a, o) => a + o.couponDiscount, 0) ?? 0;

  const add = () => {
    const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!c) return;
    if (content.coupons.some((x) => x.code === c)) return notify(`${c} already exists`, { tone: "error" });
    update((d) =>
      d.coupons.unshift({ code: c, description: "", type: "percent", value: 10, minOrder: 0, maxDiscount: 0, active: false, public: false, expiresOn: "", usageLimit: 0 })
    );
    setCode("");
    notify(`${c} added as inactive. Set it up, then switch it on.`);
  };
  const set = (i: number, patch: Partial<Coupon>) => update((d) => Object.assign(d.coupons[i], patch));
  const remove = async (i: number) => {
    const c = content.coupons[i];
    if (!(await ask({ title: `Delete ${c.code}?`, body: "Shoppers won't be able to use it any more. Past orders keep their discount.", confirm: "Delete", danger: true }))) return;
    const snap = clone(content);
    update((d) => d.coupons.splice(i, 1));
    notify(`Deleted ${c.code}`, { undo: snap });
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-aura-ink">Coupons</h1>
        <p className="text-sm text-aura-muted">Discount codes shoppers enter in their bag. “Show as offer” lists the code on product and bag pages.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="flex flex-wrap items-end gap-2 rounded-lg border border-black/5 bg-white p-4"
      >
        <Field label="New coupon code" className="min-w-[220px] flex-1">
          <input className={`${inputCls} font-mono uppercase`} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. DIWALI20" maxLength={24} />
        </Field>
        <Button type="submit" variant="accent" disabled={!code.trim()}>
          <Plus className="h-4 w-4" /> Add coupon
        </Button>
      </form>

      {content.coupons.length === 0 && <p className="rounded-lg bg-white px-5 py-10 text-center text-sm text-aura-muted">No coupons yet.</p>}

      <ul className="space-y-3">
        {content.coupons.map((c, i) => {
          const expired = !!c.expiresOn && c.expiresOn < today;
          return (
            <li key={c.code} className={`rounded-lg border border-black/5 bg-white p-4 ${!c.active || expired ? "opacity-75" : ""}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-md border border-dashed border-aura-terracotta px-2.5 py-1 font-mono text-sm font-bold text-aura-terracotta-dark">{c.code}</span>
                <span className="text-xs text-aura-muted">
                  Used {uses(c.code)}
                  {c.usageLimit ? ` / ${c.usageLimit}` : ""} times · {formatPrice(saved(c.code))} given
                  {expired && <b className="ml-1 text-red-600">· Expired</b>}
                </span>
                <span className="ml-auto flex items-center gap-3">
                  <Toggle label={`${c.code} active`} checked={c.active} onChange={(v) => set(i, { active: v })} onLabel="Active" offLabel="Off" />
                  <IconButton label="Delete coupon" className="hover:text-red-600" onClick={() => remove(i)}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Description shoppers see" className="sm:col-span-2 lg:col-span-4">
                  <input className={inputCls} value={c.description} onChange={(e) => set(i, { description: e.target.value })} placeholder="e.g. 10% off your first order, up to ₹200" maxLength={160} />
                </Field>
                <Field label="Type">
                  <select className={inputCls} value={c.type} onChange={(e) => set(i, { type: e.target.value as Coupon["type"] })}>
                    <option value="percent">% off</option>
                    <option value="flat">Flat ₹ off</option>
                  </select>
                </Field>
                <Field label={c.type === "percent" ? "Discount %" : "Discount ₹"}>
                  <input className={inputCls} type="number" min={0} max={c.type === "percent" ? 90 : undefined} value={c.value} onChange={(e) => set(i, { value: Number(e.target.value) })} />
                </Field>
                <Field label="Minimum order ₹">
                  <input className={inputCls} type="number" min={0} value={c.minOrder} onChange={(e) => set(i, { minOrder: Number(e.target.value) })} />
                </Field>
                {c.type === "percent" ? (
                  <Field label="Max discount ₹" hint="0 = no cap">
                    <input className={inputCls} type="number" min={0} value={c.maxDiscount} onChange={(e) => set(i, { maxDiscount: Number(e.target.value) })} />
                  </Field>
                ) : (
                  <div />
                )}
                <Field label="Expires on" hint="Leave empty for no expiry">
                  <input className={inputCls} type="date" value={c.expiresOn} onChange={(e) => set(i, { expiresOn: e.target.value })} />
                </Field>
                <Field label="Total uses allowed" hint="0 = unlimited">
                  <input className={inputCls} type="number" min={0} value={c.usageLimit} onChange={(e) => set(i, { usageLimit: Number(e.target.value) })} />
                </Field>
                <label className="flex items-center gap-2 self-center text-sm sm:col-span-2">
                  <input type="checkbox" className="h-4 w-4 accent-aura-emerald" checked={c.public} onChange={(e) => set(i, { public: e.target.checked })} />
                  Show as an offer on product and bag pages
                </label>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
