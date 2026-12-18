"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Lock } from "lucide-react";
import Logo, { logoFor } from "@/components/Logo";
import type { Appearance } from "@/data/theme";
import { inputCls } from "@/components/admin/ui";

export default function LoginForm({ showDefaultHint, logo }: { showDefaultHint: boolean; logo?: Appearance }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    if (res?.ok) {
      window.location.href = "/admin";
      return;
    }
    setBusy(false);
    setError(res ? (await res.json().catch(() => ({}))).error || "Couldn't sign in." : "Couldn't reach the server.");
  };

  return (
    <div className="grid min-h-screen place-items-center bg-aura-deep px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl bg-white p-7 shadow-2xl">
        <div className="-mx-7 -mt-7 mb-6 rounded-t-xl bg-aura-night px-7 py-5 text-white">
          <Logo {...logoFor(logo, "header")} href="/" />
        </div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-aura-ink">
          <Lock className="h-5 w-5 text-aura-terracotta" /> Store admin
        </h1>
        <p className="mt-1 text-sm text-aura-muted">Sign in to manage products, categories and banners.</p>
        <label className="mt-5 block">
          <span className="mb-1.5 block text-sm font-semibold text-aura-ink">Password</span>
          <input
            type="password"
            className={inputCls}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            autoComplete="current-password"
          />
        </label>
        {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-aura-terracotta font-semibold text-white transition hover:bg-aura-terracotta-dark disabled:opacity-60"
        >
          {busy && <LoaderCircle className="h-4 w-4 animate-spin" />} Sign in
        </button>
        {showDefaultHint && (
          <p className="mt-4 rounded-lg bg-aura-canvas px-3 py-2 text-xs text-aura-muted">
            First run: the password is <b>aura-admin</b>. Set your own with <code>ADMIN_PASSWORD</code> in <code>.env.local</code>.
          </p>
        )}
      </form>
    </div>
  );
}
