"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, Plus, Trash2 } from "lucide-react";
import SmartImage from "@/components/SmartImage";
import { clone, useAdmin } from "@/components/admin/AdminContext";
import { Button, Field, IconButton, ImageDrop, TintPicker, Toggle, inputCls } from "@/components/admin/ui";
import { BANNER_GROUPS, categoryPath, type Banner, type BannerGroup } from "@/data/products";

const BASE_LINKS = [
  { href: "/products", label: "All products" },
  { href: "/products?sort=discount", label: "Deals (biggest discount)" },
  { href: "/products?sort=popular", label: "Best sellers" },
  { href: "/products?sort=new", label: "New arrivals" },
  { href: "/#featured", label: "Featured Products section" },
];

const isGroup = (v: string): v is BannerGroup => BANNER_GROUPS.some((g) => g.id === v);

export default function BannersView({ filter = "" }: { filter?: string }) {
  const { content, update, notify, ask, library } = useAdmin();
  const [group, setGroup] = useState<BannerGroup>(isGroup(filter) ? filter : "hero");

  useEffect(() => {
    if (isGroup(filter)) setGroup(filter);
  }, [filter]);

  const meta = BANNER_GROUPS.find((g) => g.id === group)!;
  const LINKS = [...BASE_LINKS, ...content.categories.map((c) => ({ href: `/products?category=${c.id}`, label: `Category: ${categoryPath(content.categories, c.id)}` }))];
  const list = content.banners[group];

  const set = (i: number, patch: Partial<Banner>) => update((d) => Object.assign(d.banners[group][i], patch));
  const move = (i: number, dir: -1 | 1) =>
    update((d) => {
      const l = d.banners[group];
      const j = i + dir;
      if (j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]];
    });
  const add = () => {
    update((d) =>
      d.banners[group].push({
        id: `${group}-${Date.now().toString(36)}`,
        title: "New banner headline",
        subtitle: group === "mini" ? "" : "A short supporting line.",
        cta: "Shop Now",
        href: "/products",
        bg: "bg-aura-sand",
        images: [],
        category: content.categories[0]?.id ?? "",
        active: false,
      })
    );
    notify("Banner added as hidden. Fill it in, then switch it on.");
  };
  const remove = async (i: number) => {
    const ok = await ask({ title: "Delete this banner?", body: `“${list[i].title}” will be removed.`, confirm: "Delete", danger: true });
    if (!ok) return;
    const snapshot = clone(content);
    update((d) => d.banners[group].splice(i, 1));
    notify("Banner deleted", { undo: snapshot });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-aura-ink">Banners</h1>
          <p className="text-sm text-aura-muted">
            {meta.hint}. Image size: {meta.size}.
          </p>
        </div>
        <Button variant="accent" onClick={add}>
          <Plus className="h-4 w-4" /> Add {meta.label.toLowerCase()} banner
        </Button>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-lg border border-black/5 bg-white p-1" role="tablist">
        {BANNER_GROUPS.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={group === g.id}
            onClick={() => setGroup(g.id)}
            className={`shrink-0 rounded-md px-4 py-2 text-sm font-semibold transition ${
              group === g.id ? "bg-aura-emerald text-white" : "text-aura-ink/70 hover:bg-aura-canvas"
            }`}
          >
            {g.label} <span className="ml-1 opacity-70">{content.banners[g.id].filter((b) => b.active !== false).length}</span>
          </button>
        ))}
      </div>

      {!list.length && (
        <div className="rounded-lg border border-dashed border-black/15 bg-white px-6 py-12 text-center text-sm text-aura-muted">
          No {meta.label.toLowerCase()} banners. This section is hidden on the landing page until you add one.
        </div>
      )}

      <ul className="space-y-4">
        {list.map((b, i) => (
          <li key={b.id} className="rounded-lg border border-black/5 bg-white">
            <div className="flex flex-wrap items-center gap-2 border-b border-aura-line px-4 py-2.5">
              <span className="text-sm font-bold text-aura-ink">
                {meta.label} banner {i + 1}
              </span>
              <span className="ml-auto" />
              <Toggle label="Banner visible" checked={b.active !== false} onChange={(v) => set(i, { active: v })} onLabel="Shown" offLabel="Hidden" />
              <IconButton label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp className="h-4 w-4" />
              </IconButton>
              <IconButton label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown className="h-4 w-4" />
              </IconButton>
              <IconButton label="Delete banner" onClick={() => remove(i)} className="hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </div>

            <div className="grid gap-5 p-4 lg:grid-cols-[1.05fr_1fr]">
              {/* Live preview */}
              <div>
                <p className="mb-1.5 text-sm font-semibold text-aura-ink">Preview</p>
                <div className={`relative flex min-h-[190px] items-center overflow-hidden rounded-xl p-5 ${b.bg} ${b.active === false ? "opacity-60" : ""}`}>
                  <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/40" />
                  <div className="relative z-10 max-w-[55%]">
                    <p className="font-display text-xl font-semibold leading-tight text-aura-ink [text-wrap:balance]">{b.title || "Headline"}</p>
                    {b.subtitle && group !== "mini" && <p className="mt-1.5 text-xs text-aura-ink/70">{b.subtitle}</p>}
                    <span
                      className={`mt-3 inline-flex items-center gap-1 text-xs font-semibold ${
                        group === "hero"
                          ? "rounded-full bg-aura-emerald px-3 py-1.5 text-white"
                          : "rounded-full bg-white px-3 py-1.5 text-aura-ink"
                      }`}
                    >
                      {b.cta || "Shop Now"} <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                  <div className="absolute inset-y-0 right-0 flex w-[42%] items-center justify-end gap-2 p-3">
                    {meta.slots > 1 && b.images[1] && (
                      <SmartImage src={b.images[1]} alt="" category={b.category} className="hidden h-[55%] w-[42%] self-end rounded-lg ring-2 ring-white/60 sm:block" />
                    )}
                    <SmartImage src={b.images[0]} alt="" category={b.category} className="h-[80%] w-full rounded-lg ring-2 ring-white/60 sm:w-[56%]" />
                  </div>
                </div>
                <div className={`mt-4 grid gap-3 ${meta.slots > 1 ? "grid-cols-2" : "grid-cols-1 sm:max-w-[50%]"}`}>
                  {Array.from({ length: meta.slots }, (_, k) => (
                    <div key={k}>
                      <p className="mb-1.5 text-xs font-semibold text-aura-muted">{k === 0 ? "Main image" : "Second image (desktop)"}</p>
                      <ImageDrop
                        value={b.images[k] ?? ""}
                        onChange={(v) => {
                          const imgs = Array.from({ length: Math.max(b.images.length, k + 1) }, (_, n) => (n === k ? v : b.images[n] ?? ""));
                          set(i, { images: imgs });
                        }}
                        category={b.category}
                        library={library}
                        className="aspect-[4/3]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Fields */}
              <div className="space-y-4">
                <Field label="Headline">
                  <input className={inputCls} value={b.title} onChange={(e) => set(i, { title: e.target.value })} maxLength={160} />
                </Field>
                {group !== "mini" && (
                  <Field label="Supporting line">
                    <input className={inputCls} value={b.subtitle ?? ""} onChange={(e) => set(i, { subtitle: e.target.value })} maxLength={240} />
                  </Field>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Button text">
                    <input className={inputCls} value={b.cta} onChange={(e) => set(i, { cta: e.target.value })} maxLength={40} />
                  </Field>
                  <Field label="Button goes to">
                    <select
                      className={inputCls}
                      value={LINKS.some((l) => l.href === b.href) ? b.href : "custom"}
                      onChange={(e) => set(i, { href: e.target.value === "custom" ? "https://" : e.target.value })}
                    >
                      {LINKS.map((l) => (
                        <option key={l.href} value={l.href}>
                          {l.label}
                        </option>
                      ))}
                      <option value="custom">Another page / link…</option>
                    </select>
                  </Field>
                </div>
                {!LINKS.some((l) => l.href === b.href) && (
                  <Field label="Link address" hint="e.g. /collections/skincare or https://…">
                    <input className={inputCls} value={b.href} onChange={(e) => set(i, { href: e.target.value })} maxLength={300} />
                  </Field>
                )}
                <div>
                  <span className="mb-1.5 block text-sm font-semibold text-aura-ink">Background colour</span>
                  <TintPicker value={b.bg} onChange={(v) => set(i, { bg: v })} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
