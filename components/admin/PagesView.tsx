"use client";

import { useState } from "react";
import { ExternalLink, RotateCcw } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import { Button, Field, inputCls } from "@/components/admin/ui";
import { DEFAULT_PAGES, PAGE_LIST, PLACEHOLDERS, type PageId } from "@/data/pages";

/** Admin → Policy pages: edit Privacy, Returns & refunds, Shipping and Terms */
export default function PagesView() {
  const { content, update, notify, ask } = useAdmin();
  const [id, setId] = useState<PageId>("privacy-policy");
  const page = content.pages[id];
  const set = (patch: { title?: string; body?: string }) =>
    update((d) => Object.assign(d.pages[id], patch, { updatedAt: Date.now() }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-aura-ink">Policy pages</h1>
          <p className="text-sm text-aura-muted">Linked from the footer. Ready-made text is filled in — read it through and change anything that doesn&rsquo;t match how you work.</p>
        </div>
        <a href={`/policies/${id}`} target="_blank" rel="noreferrer">
          <Button variant="outline">
            <ExternalLink className="h-4 w-4" /> View page
          </Button>
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        {PAGE_LIST.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setId(p.id)}
            aria-pressed={id === p.id}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${id === p.id ? "bg-aura-emerald text-white" : "bg-white text-aura-ink ring-1 ring-black/10 hover:ring-aura-emerald/40"}`}
          >
            {content.pages[p.id].title}
          </button>
        ))}
      </div>

      <section className="grid gap-5 rounded-lg border border-black/5 bg-white p-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-4">
          <Field label="Page title">
            <input className={inputCls} value={page.title} onChange={(e) => set({ title: e.target.value })} maxLength={80} />
          </Field>
          <Field label="Text">
            <textarea
              className={`${inputCls} h-[520px] resize-y py-3 font-mono text-[13px] leading-6`}
              value={page.body}
              onChange={(e) => set({ body: e.target.value })}
              spellCheck
            />
          </Field>
          <Button
            variant="outline"
            onClick={async () => {
              if (await ask({ title: "Go back to the ready-made text?", body: "Your changes to this page will be replaced.", confirm: "Reset page" })) {
                update((d) => void (d.pages[id] = { ...DEFAULT_PAGES[id], updatedAt: Date.now() }));
                notify("Page reset to the ready-made text");
              }
            }}
          >
            <RotateCcw className="h-4 w-4" /> Reset to ready-made text
          </Button>
        </div>
        <aside className="space-y-4 text-sm">
          <div className="rounded-lg bg-aura-canvas p-4">
            <p className="mb-2 font-semibold text-aura-ink">Formatting</p>
            <ul className="space-y-1.5 text-aura-ink/80">
              <li>
                <code>## Heading</code> — a section heading
              </li>
              <li>
                <code>- item</code> — a bullet point
              </li>
              <li>
                <code>**bold**</code> — bold words
              </li>
              <li>Leave an empty line between paragraphs.</li>
            </ul>
          </div>
          <div className="rounded-lg bg-aura-canvas p-4">
            <p className="mb-2 font-semibold text-aura-ink">Filled in automatically</p>
            <ul className="space-y-1.5">
              {PLACEHOLDERS.map((p) => (
                <li key={p.key}>
                  <code className="text-aura-emerald">{p.key}</code> <span className="text-aura-muted">{p.meaning}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs leading-5 text-aura-muted">
            The ready-made text is a starting point, not legal advice. For a business, have it checked against how you actually handle data, returns and refunds.
          </p>
        </aside>
      </section>
    </div>
  );
}
