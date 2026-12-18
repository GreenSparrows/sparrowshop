"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, FileUp, Pencil, Plus, Search, Trash2 } from "lucide-react";
import SmartImage from "@/components/SmartImage";
import { clone, uniqueId, useAdmin } from "@/components/admin/AdminContext";
import { Button, CategoryOptions, IconButton, Toggle, inputCls } from "@/components/admin/ui";
import ProductImport from "@/components/admin/ProductImport";
import PriceEdit from "@/components/admin/PriceEdit";
import { categoryPath, discountPercent, formatPrice, hasVariants, slugify, type Inventory, type Product, type StoreContent } from "@/data/products";

export const stockTotal = (p: Product, inv: Inventory) =>
  hasVariants(p) ? p.variants.reduce((a, v) => a + (inv[v.id] ?? 0), 0) : inv[p.id] ?? 0;

type Sort = "order" | "title" | "price-asc" | "price-desc" | "discount" | "stock";

const removeFromSections = (d: StoreContent, ids: Set<string>) => {
  const s = d.sections;
  s.bestSellers = s.bestSellers.filter((x) => !ids.has(x));
  s.bestDeals = s.bestDeals.filter((x) => !ids.has(x));
  s.featuredLeft = s.featuredLeft.filter((x) => !ids.has(x));
  s.featuredRight = s.featuredRight.filter((x) => !ids.has(x));
  if (ids.has(s.featuredSpotlight)) s.featuredSpotlight = "";
};

export default function ProductsView({ filter }: { filter: string }) {
  const { content, update, notify, ask, openProduct, inventory } = useAdmin();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState<"all" | "live" | "draft">("all");
  const [sort, setSort] = useState<Sort>("order");
  const [problems, setProblems] = useState(filter === "problems");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);

  useEffect(() => setProblems(filter === "problems"), [filter]);

  const { products, categories, sections } = content;
  const tags = (id: string) =>
    [
      sections.bestSellers.includes(id) && "Best Seller",
      sections.bestDeals.includes(id) && "Deal",
      (sections.featuredLeft.includes(id) || sections.featuredRight.includes(id)) && "Featured",
      sections.featuredSpotlight === id && "Spotlight",
    ].filter(Boolean) as string[];

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    let l = products.filter(
      (p) =>
        (cat === "all" || p.category === cat || categories.find((c) => c.id === p.category)?.parent === cat) &&
        (status === "all" || p.status === status) &&
        (!term || p.title.toLowerCase().includes(term) || p.id.includes(term)) &&
        (!problems || !p.image || p.price <= 0 || p.price > p.mrp || stockTotal(p, inventory) <= 0)
    );
    if (sort === "title") l = [...l].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "price-asc") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") l = [...l].sort((a, b) => b.price - a.price);
    if (sort === "discount") l = [...l].sort((a, b) => discountPercent(b) - discountPercent(a));
    if (sort === "stock") l = [...l].sort((a, b) => stockTotal(a, inventory) - stockTotal(b, inventory));
    return l;
  }, [products, q, cat, status, sort, problems, inventory]);

  const allChecked = list.length > 0 && list.every((p) => selected.has(p.id));
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(list.map((p) => p.id)));
  const toggleOne = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const setStatusFor = (ids: Set<string>, st: Product["status"]) => {
    update((d) => d.products.forEach((p) => ids.has(p.id) && (p.status = st)));
    notify(`${ids.size} product${ids.size > 1 ? "s" : ""} ${st === "live" ? "now live" : "moved to drafts"}`);
  };

  const remove = async (ids: Set<string>) => {
    const one = ids.size === 1 ? products.find((p) => ids.has(p.id)) : null;
    const ok = await ask({
      title: one ? "Delete this product?" : `Delete ${ids.size} products?`,
      body: one
        ? `“${one.title}” will be removed from the store and from every homepage section.`
        : "They will be removed from the store and from every homepage section.",
      confirm: "Delete",
      danger: true,
    });
    if (!ok) return;
    const snapshot = clone(content);
    update((d) => {
      d.products = d.products.filter((p) => !ids.has(p.id));
      removeFromSections(d, ids);
    });
    setSelected(new Set());
    notify(one ? `Deleted “${one.title}”` : `Deleted ${ids.size} products`, { undo: snapshot });
  };

  const duplicate = (p: Product) => {
    update((d) => {
      const id = uniqueId(slugify(`${p.title} copy`), d.products.map((x) => x.id));
      const copy = { ...clone(p), id, title: `${p.title} (copy)`, status: "draft" as const };
      copy.variants = copy.variants.map((v) => ({ ...v, id: `${id}--${v.id.split("--").pop()}` }));
      d.products.splice(d.products.findIndex((x) => x.id === p.id) + 1, 0, copy);
    });
    notify("Copy saved as a draft");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-aura-ink">Products</h1>
          <p className="text-sm text-aura-muted">
            {products.length} products · {products.filter((p) => p.status === "live").length} live
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setImporting(true)}>
            <FileUp className="h-4 w-4" /> Import products
          </Button>
          <Button variant="accent" onClick={() => openProduct("new")}>
            <Plus className="h-4 w-4" /> Add product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-2 rounded-lg border border-black/5 bg-white p-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_150px_190px]">
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aura-muted" />
          <span className="sr-only">Search products</span>
          <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="all">All categories</option>
            <CategoryOptions categories={categories} />
          </select>
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="all">Live & drafts</option>
            <option value="live">Live only</option>
            <option value="draft">Drafts only</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Sort</span>
          <select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="order">Sort: store order</option>
            <option value="title">Sort: name A–Z</option>
            <option value="price-asc">Sort: price low–high</option>
            <option value="price-desc">Sort: price high–low</option>
            <option value="discount">Sort: biggest discount</option>
            <option value="stock">Sort: lowest stock</option>
          </select>
        </label>
      </div>
      {problems && (
        <p className="text-sm text-aura-muted">
          Showing products that need fixing.{" "}
          <button className="font-semibold text-aura-emerald hover:underline" onClick={() => setProblems(false)}>
            Show all
          </button>
        </p>
      )}

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="sticky top-[7.5rem] z-30 flex flex-wrap items-center gap-2 rounded-lg bg-aura-deep px-4 py-2.5 text-sm text-white shadow-lg lg:top-20">
          <span className="mr-auto font-semibold">{selected.size} selected</span>
          <Button variant="ghost" className="h-9 text-white hover:bg-white/10" onClick={() => setStatusFor(selected, "live")}>
            Make live
          </Button>
          <Button variant="ghost" className="h-9 text-white hover:bg-white/10" onClick={() => setStatusFor(selected, "draft")}>
            Move to drafts
          </Button>
          <Button variant="ghost" className="h-9 text-red-200 hover:bg-white/10" onClick={() => remove(selected)}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
          <Button variant="ghost" className="h-9 text-white/70 hover:bg-white/10" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {/* List */}
      <div className="overflow-hidden rounded-lg border border-black/5 bg-white">
        <div className="hidden grid-cols-[32px_56px_1fr_150px_170px_100px_116px] items-center gap-3 border-b border-aura-line px-4 py-2.5 text-xs font-semibold text-aura-muted md:grid">
          <input type="checkbox" aria-label="Select all" className="h-4 w-4 accent-aura-emerald" checked={allChecked} onChange={toggleAll} />
          <span />
          <span>Product</span>
          <span>Category · stock</span>
          <span className="text-right">Price · MRP (click to edit)</span>
          <span>Status</span>
          <span />
        </div>
        {list.length === 0 && (
          <div className="px-6 py-14 text-center">
            <p className="font-semibold text-aura-ink">No products match.</p>
            <p className="mt-1 text-sm text-aura-muted">Try a different search or filter, or add a new product.</p>
          </div>
        )}
        <ul className="divide-y divide-aura-line">
          {list.map((p) => {
            const pct = discountPercent(p);
            const bad = p.price > p.mrp || p.price <= 0;
            return (
              <li
                key={p.id}
                className={`grid grid-cols-[32px_56px_1fr_auto] items-center gap-3 px-4 py-3 md:grid-cols-[32px_56px_1fr_150px_170px_100px_116px] ${
                  selected.has(p.id) ? "bg-aura-sage/40" : ""
                }`}
              >
                <input
                  type="checkbox"
                  aria-label={`Select ${p.title}`}
                  className="h-4 w-4 accent-aura-emerald"
                  checked={selected.has(p.id)}
                  onChange={() => toggleOne(p.id)}
                />
                <button onClick={() => openProduct(p.id)} className="overflow-hidden rounded-md" aria-label={`Edit ${p.title}`}>
                  <SmartImage src={p.image} alt="" category={p.category} className="h-14 w-14" />
                </button>
                <div className="min-w-0">
                  <button onClick={() => openProduct(p.id)} className="block max-w-full truncate text-left text-sm font-semibold text-aura-ink hover:text-aura-emerald">
                    {p.title}
                  </button>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {!p.image && <span className="rounded bg-aura-peach px-1.5 py-0.5 text-[11px] font-semibold text-aura-terracotta-dark">No photo</span>}
                    {stockTotal(p, inventory) <= 0 && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">Sold out</span>}
                    {tags(p.id).map((t) => (
                      <span key={t} className="rounded bg-aura-sage px-1.5 py-0.5 text-[11px] font-semibold text-aura-emerald">
                        {t}
                      </span>
                    ))}
                    <span className="text-[11px] text-aura-muted md:hidden">
                      {formatPrice(p.price)} · {categoryPath(categories, p.category)}
                    </span>
                  </div>
                </div>
                <span className="hidden min-w-0 text-sm md:block">
                  <span className="block truncate text-aura-ink/80">{categoryPath(categories, p.category)}</span>
                  <StockLabel n={stockTotal(p, inventory)} variants={hasVariants(p) ? p.variants.length : 0} />
                </span>
                <span className="hidden justify-end text-sm md:flex">
                  {hasVariants(p) ? (
                    // variant prices differ, so they're edited in the product editor
                    <button onClick={() => openProduct(p.id)} className="text-right hover:text-aura-emerald" title="Edit variant prices">
                      <span className={`font-bold ${bad ? "text-red-600" : "text-aura-ink"}`}>from {formatPrice(p.price)}</span>
                      <span className="block text-xs text-aura-muted">
                        <span className="line-through">{formatPrice(p.mrp)}</span>
                        {pct > 0 && <span className="ml-1 font-semibold text-aura-terracotta">{pct}% off</span>}
                      </span>
                      <span className="block text-[11px] font-semibold text-aura-emerald">Edit variant prices</span>
                    </button>
                  ) : (
                    <PriceEdit
                      price={p.price}
                      mrp={p.mrp}
                      label={p.title}
                      onChange={(price, mrp) =>
                        update((d) => {
                          const x = d.products.find((y) => y.id === p.id);
                          if (x) Object.assign(x, { price, mrp });
                        })
                      }
                    />
                  )}
                </span>
                <span className="hidden md:block">
                  <Toggle
                    label={`${p.title} status`}
                    checked={p.status === "live"}
                    onChange={(v) => update((d) => (d.products.find((x) => x.id === p.id)!.status = v ? "live" : "draft"))}
                  />
                </span>
                <span className="flex justify-end">
                  <IconButton label="Edit" onClick={() => openProduct(p.id)}>
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton label="Duplicate" onClick={() => duplicate(p)} className="hidden sm:grid">
                    <Copy className="h-4 w-4" />
                  </IconButton>
                  <IconButton label="Delete" onClick={() => remove(new Set([p.id]))} className="hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {importing && <ProductImport onClose={() => setImporting(false)} />}
    </div>
  );
}

function StockLabel({ n, variants }: { n: number; variants: number }) {
  return (
    <span className={`text-xs font-semibold ${n <= 0 ? "text-red-600" : n <= 5 ? "text-aura-terracotta-dark" : "text-aura-muted"}`}>
      {n <= 0 ? "Sold out" : `${n} in stock`}
      {variants > 0 && <span className="font-normal text-aura-muted"> · {variants} variants</span>}
    </span>
  );
}
