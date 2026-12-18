import { cookies } from "next/headers";
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { readCustomers, sessionSecret } from "@/lib/content";
import type { Customer, PublicCustomer } from "@/data/orders";

const scrypt = promisify(scryptCb) as (pw: string, salt: string, len: number) => Promise<Buffer>;
export const SESSION_COOKIE = "aura_session";
const SESSION_DAYS = 30;

export async function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(pw, salt, 32)).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export async function checkPassword(pw: string, stored: string) {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const got = await scrypt(pw, salt, 32);
  const want = Buffer.from(hash, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");

export async function startSession(customerId: string) {
  const exp = Date.now() + SESSION_DAYS * 86400000;
  const payload = Buffer.from(JSON.stringify({ id: customerId, exp })).toString("base64url");
  const token = `${payload}.${sign(payload, await sessionSecret())}`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.ADMIN_INSECURE_COOKIE !== "1",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}

/** The signed-in customer's id, or null. */
export async function sessionCustomerId(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload, await sessionSecret());
  if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    const { id, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { id: string; exp: number };
    return exp > Date.now() ? id : null;
  } catch {
    return null;
  }
}

export async function currentCustomer(): Promise<Customer | null> {
  const id = await sessionCustomerId();
  if (!id) return null;
  return (await readCustomers()).find((c) => c.id === id) ?? null;
}

export const toPublic = (c: Customer): PublicCustomer => {
  const { passwordHash, providers, ...rest } = c;
  return { ...rest, hasPassword: !!passwordHash, linked: (["google", "facebook"] as const).filter((p) => providers?.[p]) };
};
