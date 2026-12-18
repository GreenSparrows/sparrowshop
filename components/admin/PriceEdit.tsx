"use client";

import { useEffect, useState } from "react";

/**
 * Two small inputs for Selling price and MRP. Changes are applied when you
 * leave a box or press Enter, so typing doesn't save half-typed numbers.
 */
export default function PriceEdit({
  price,
  mrp,
  onChange,
  label = "",
}: {
  price: number;
  mrp: number;
  onChange: (price: number, mrp: number) => void;
  /** Used in the inputs' accessible names, e.g. the product title */
  label?: string;
}) {
  const [p, setP] = useState(String(price));
  const [m, setM] = useState(String(mrp));
  useEffect(() => setP(String(price)), [price]);
  useEffect(() => setM(String(mrp)), [mrp]);

  const num = (v: string) => Math.round(Number(v.replace(/[^\d.]/g, "")) * 100) / 100;
  const commit = () => {
    const np = num(p);
    const nm = num(m);
    if (!(np > 0)) return setP(String(price));
    // MRP can't be below the selling price
    const finalM = nm >= np ? nm : np;
    setM(String(finalM));
    if (np !== price || finalM !== mrp) onChange(np, finalM);
  };
  const off = num(m) > num(p) && num(p) > 0 ? Math.round((1 - num(p) / num(m)) * 100) : 0;

  const box = (value: string, set: (v: string) => void, name: string, strong?: boolean) => (
    <label className="flex items-center rounded-md border border-black/10 bg-white focus-within:border-aura-emerald focus-within:ring-2 focus-within:ring-aura-emerald/15">
      <span className="pl-2 text-xs text-aura-muted">₹</span>
      <input
        inputMode="decimal"
        value={value}
        aria-label={`${name}${label ? ` for ${label}` : ""}`}
        onChange={(e) => set(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className={`h-8 w-[72px] bg-transparent px-1.5 text-right text-sm outline-none ${strong ? "font-bold text-aura-ink" : "text-aura-muted"}`}
      />
    </label>
  );

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <span className="w-9 text-right text-[11px] font-semibold text-aura-muted">Price</span>
        {box(p, setP, "Selling price", true)}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-9 text-right text-[11px] font-semibold text-aura-muted">MRP</span>
        {box(m, setM, "MRP")}
      </div>
      <span className="h-3 text-[11px] font-semibold text-aura-terracotta">{off > 0 ? `${off}% off` : ""}</span>
    </div>
  );
}
