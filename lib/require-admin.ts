import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/auth";

/** Second check inside every admin API route (in addition to middleware). */
export async function requireAdmin(): Promise<Response | null> {
  const store = await cookies();
  if (await isAdmin(store.get(ADMIN_COOKIE)?.value)) return null;
  return Response.json({ error: "Please sign in again." }, { status: 401 });
}
