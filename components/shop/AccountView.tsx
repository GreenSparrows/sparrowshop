"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, LoaderCircle, LogOut, MapPin, Package, Trash2, User } from "lucide-react";
import SmartImage from "@/components/SmartImage";
import ProfilePhoto from "@/components/shop/ProfilePhoto";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/data/products";
import { formatAddress, type OrderStatus } from "@/data/orders";

interface OrderRow {
  id: string;
  url: string;
  createdAt: number;
  total: number;
  status: OrderStatus;
  statusLabel: string;
  items: { title: string; image: string; category: string; qty: number; variantLabel: string }[];
}

const input = "h-12 w-full rounded-lg border border-black/15 bg-white px-3 text-[16px] outline-none focus:border-aura-emerald";

export default function AccountView({ next, signIn, error }: { next: string; signIn: SignInOptions; error: string }) {
  const router = useRouter();
  const { customer, customerReady, refreshCustomer, notify } = useStore();
  const [orders, setOrders] = useState<OrderRow[] | null>(null);

  useEffect(() => {
    if (!customer) return;
    fetch("/api/account", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { orders?: OrderRow[] }) => setOrders(d.orders ?? []))
      .catch(() => setOrders([]));
  }, [customer]);

  if (!customerReady)
    return (
      <main className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="h-7 w-7 animate-spin text-aura-emerald" />
      </main>
    );

  if (!customer)
    return (
      <AuthForms
        signIn={signIn}
        next={next}
        initialError={error}
        onDone={async () => {
          await refreshCustomer();
          if (next) router.push(next);
        }}
      />
    );

  const logout = async () => {
    await fetch("/api/account/logout", { method: "POST" });
    await refreshCustomer();
    notify("Signed out");
  };

  const removeAddress = async (i: number) => {
    const list = customer.addresses.filter((_, n) => n !== i);
    const r = await fetch("/api/account/addresses", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addresses: list }) });
    if (r.ok) {
      await refreshCustomer();
      notify("Address removed");
    }
  };

  return (
    <main className="mx-auto max-w-[980px] px-3 pb-12 pt-5 sm:px-4">
      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-xl bg-aura-deep p-5 text-white">
        <ProfilePhoto name={customer.name} avatar={customer.avatar} />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-white/60">Hello,</p>
          <h1 className="truncate text-xl font-bold">{customer.name || "AURA shopper"}</h1>
          <p className="truncate text-sm text-white/70">{[customer.email, customer.phone ? `+91 ${customer.phone}` : ""].filter(Boolean).join(" · ")}</p>
        </div>
        <button onClick={logout} className="inline-flex h-10 items-center gap-2 rounded-lg bg-white/10 px-3 text-sm font-semibold hover:bg-white/15 sm:px-4" aria-label="Sign out">
          <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>

      {(!customer.name || !customer.email) && <CompleteProfile name={customer.name} email={customer.email} onSaved={refreshCustomer} />}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-lg border border-aura-line bg-white">
          <h2 className="flex items-center gap-2 border-b border-aura-line px-4 py-3 font-bold text-aura-ink">
            <Package className="h-4 w-4 text-aura-emerald" /> My orders
          </h2>
          {orders === null ? (
            <div className="grid place-items-center py-10">
              <LoaderCircle className="h-6 w-6 animate-spin text-aura-emerald" />
            </div>
          ) : orders.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-aura-muted">
              No orders yet.{" "}
              <Link href="/products" className="font-semibold text-aura-emerald">
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-aura-line">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={o.url} className="flex items-center gap-3 px-4 py-3 hover:bg-aura-canvas">
                    <SmartImage src={o.items[0]?.image} alt="" category={o.items[0]?.category ?? ""} className="h-16 w-16 shrink-0 rounded-md" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold text-aura-ink">
                        {o.items[0]?.title}
                        {o.items.length > 1 && <span className="font-normal text-aura-muted"> + {o.items.length - 1} more</span>}
                      </p>
                      <p className={`text-xs font-bold ${o.status === "cancelled" ? "text-red-600" : o.status === "delivered" ? "text-aura-emerald" : "text-aura-terracotta-dark"}`}>
                        {o.statusLabel}
                      </p>
                      <p className="text-xs text-aura-muted">
                        {o.id} · {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-aura-ink">{formatPrice(o.total)}</span>
                    <ChevronRight className="h-4 w-4 text-aura-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="self-start rounded-lg border border-aura-line bg-white">
          <h2 className="flex items-center gap-2 border-b border-aura-line px-4 py-3 font-bold text-aura-ink">
            <MapPin className="h-4 w-4 text-aura-emerald" /> Saved addresses
          </h2>
          {customer.addresses.length ? (
            <ul className="divide-y divide-aura-line">
              {customer.addresses.map((a, i) => (
                <li key={i} className="flex gap-2 px-4 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-aura-ink">{a.name}</p>
                    <p className="text-aura-ink/75">{formatAddress(a)}</p>
                  </div>
                  <button onClick={() => removeAddress(i)} aria-label="Remove address" className="self-start rounded-md p-1.5 text-aura-muted hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-aura-muted">Addresses you use at checkout are saved here.</p>
          )}
        </section>
      </div>
    </main>
  );
}

export interface SignInOptions {
  google: boolean;
  facebook: boolean;
  phone: boolean;
  /** SMS isn't set up yet: the code is shown on screen (only while developing) */
  phoneTest: boolean;
}

const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
    <path fill="#fff" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" />
  </svg>
);

function AuthForms({ onDone, signIn, next, initialError }: { onDone: () => Promise<void>; signIn: SignInOptions; next: string; initialError: string }) {
  const [mode, setMode] = useState<"login" | "register" | "phone">(signIn.phone ? "phone" : "login");
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  // mobile sign-in
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState("");
  const [testCode, setTestCode] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const post = async (url: string, body: unknown) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = ((await r?.json().catch(() => ({}))) ?? {}) as { error?: string; testCode?: string };
    return { ok: !!r?.ok, d };
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    if (mode === "phone") {
      if (!otpSent) {
        const { ok, d } = await post("/api/auth/otp/send", { phone: f.phone });
        setBusy(false);
        if (!ok) return setError(d.error || "Couldn't send the code.");
        setOtpSent(true);
        setTestCode(d.testCode ?? "");
        setWait(30);
        return;
      }
      const { ok, d } = await post("/api/auth/otp/verify", { phone: f.phone, code });
      if (ok) return void (await onDone());
      setBusy(false);
      return setError(d.error || "That code isn't right.");
    }
    const { ok, d } = await post(`/api/account/${mode}`, f);
    if (ok) return void (await onDone());
    setBusy(false);
    setError(d.error || "Something went wrong. Please try again.");
  };

  const resend = async () => {
    setError("");
    const { ok, d } = await post("/api/auth/otp/send", { phone: f.phone });
    if (!ok) return setError(d.error || "Couldn't send the code.");
    setTestCode(d.testCode ?? "");
    setCode("");
    setWait(30);
  };

  const tabs = [...(signIn.phone ? (["phone"] as const) : []), "login", "register"] as const;
  const tabLabel = { phone: "Mobile", login: "Email", register: "Create account" } as const;
  const nextQ = next ? `?next=${encodeURIComponent(next)}` : "";
  const social = signIn.google || signIn.facebook;

  return (
    <main className="mx-auto grid max-w-4xl gap-0 overflow-hidden px-3 py-8 sm:px-4 md:grid-cols-2 md:py-14">
      <div className="hidden flex-col justify-end rounded-l-xl bg-aura-deep p-8 text-white md:flex">
        <User className="h-10 w-10 text-aura-terracotta" />
        <h1 className="mt-4 text-2xl font-bold">{mode === "register" ? "Join AURA" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-white/70">Track orders, save addresses and check out faster. You can always buy as a guest too.</p>
      </div>
      <div className="rounded-xl border border-aura-line bg-white p-6 md:rounded-l-none md:p-8">
        {social && (
          <>
            <div className="space-y-2.5">
              {signIn.google && (
                <a href={`/api/auth/google/start${nextQ}`} className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-black/15 bg-white font-semibold text-aura-ink transition hover:bg-aura-canvas">
                  <GoogleIcon /> Continue with Google
                </a>
              )}
              {signIn.facebook && (
                <a href={`/api/auth/facebook/start${nextQ}`} className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#1877F2] font-semibold text-white transition hover:bg-[#166FE5]">
                  <FacebookIcon /> Continue with Facebook
                </a>
              )}
            </div>
            <div className="my-5 flex items-center gap-3 text-xs text-aura-muted">
              <span className="h-px flex-1 bg-aura-line" /> or <span className="h-px flex-1 bg-aura-line" />
            </div>
          </>
        )}
        <form onSubmit={submit}>
          <div className={`mb-6 grid rounded-lg bg-aura-canvas p-1 text-sm font-semibold ${tabs.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {tabs.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError("");
                }}
                className={`rounded-md py-2.5 transition ${mode === m ? "bg-white text-aura-emerald shadow-sm" : "text-aura-muted"}`}
              >
                {tabLabel[m]}
              </button>
            ))}
          </div>
          <div className="space-y-4">
            {mode === "phone" ? (
              <>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-aura-ink">Mobile number</span>
                  <div className="flex">
                    <span className="grid h-12 place-items-center rounded-l-lg border border-r-0 border-black/15 bg-aura-canvas px-3 text-sm text-aura-muted">+91</span>
                    <input
                      className={`${input} rounded-l-none`}
                      inputMode="tel"
                      value={f.phone}
                      onChange={(e) => {
                        setF({ ...f, phone: e.target.value });
                        if (otpSent) {
                          setOtpSent(false);
                          setCode("");
                        }
                      }}
                      autoComplete="tel-national"
                      placeholder="98765 43210"
                      required
                    />
                  </div>
                </label>
                {otpSent && (
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-aura-ink">6-digit code sent by SMS</span>
                    <input
                      className={`${input} text-center text-lg tracking-[0.5em]`}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                      autoFocus
                      required
                    />
                    <span className="mt-1.5 flex justify-between text-xs text-aura-muted">
                      <span>Code expires in 5 minutes</span>
                      <button type="button" disabled={wait > 0} onClick={resend} className="font-semibold text-aura-emerald disabled:text-aura-muted">
                        {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
                      </button>
                    </span>
                  </label>
                )}
                {testCode && (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Test mode (no SMS service set up yet): your code is <b className="font-mono text-sm">{testCode}</b>
                  </p>
                )}
              </>
            ) : (
              <>
                {mode === "register" && (
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-aura-ink">Full name</span>
                    <input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" required />
                  </label>
                )}
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-aura-ink">Email</span>
                  <input className={input} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" required />
                </label>
                {mode === "register" && (
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-aura-ink">Mobile number (optional)</span>
                    <input className={input} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
                  </label>
                )}
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-aura-ink">Password</span>
                  <input
                    className={input}
                    type="password"
                    value={f.password}
                    onChange={(e) => setF({ ...f, password: e.target.value })}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    minLength={mode === "register" ? 8 : undefined}
                    required
                  />
                  {mode === "register" && <span className="mt-1 block text-xs text-aura-muted">At least 8 characters</span>}
                </label>
              </>
            )}
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-aura-terracotta font-bold text-white disabled:opacity-60">
              {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {mode === "phone" ? (otpSent ? "Verify & sign in" : "Send code") : mode === "login" ? "Sign in" : "Create account"}
            </button>
            <p className="text-center text-sm text-aura-muted">
              Just want to buy?{" "}
              <Link href="/cart" className="font-semibold text-aura-emerald hover:underline">
                Check out as a guest
              </Link>
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}

/** Shown when the account has no name or email yet (mobile or Facebook sign-in) */
function CompleteProfile({ name, email, onSaved }: { name: string; email: string; onSaved: () => Promise<void> }) {
  const [f, setF] = useState({ name, email });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch("/api/account/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }).catch(() => null);
    const d = ((await r?.json().catch(() => ({}))) ?? {}) as { error?: string };
    setBusy(false);
    if (r?.ok) await onSaved();
    else setError(d.error || "Couldn't save. Please try again.");
  };
  return (
    <form onSubmit={save} className="mb-4 rounded-lg border border-aura-terracotta/40 bg-aura-terracotta/5 p-4">
      <p className="font-bold text-aura-ink">Finish setting up your account</p>
      <p className="mt-0.5 text-sm text-aura-muted">Add your email so we can send order confirmations and delivery updates.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1.3fr_auto]">
        <input className={input} placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" required />
        <input className={input} type="email" placeholder="Email address" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" required />
        <button disabled={busy} className="flex h-12 items-center justify-center gap-2 rounded-lg bg-aura-terracotta px-5 font-bold text-white disabled:opacity-60">
          {busy && <LoaderCircle className="h-4 w-4 animate-spin" />} Save
        </button>
      </div>
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
    </form>
  );
}
