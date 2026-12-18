import { readCustomers } from "@/lib/content";
import { checkPassword, startSession, toPublic } from "@/lib/customer-auth";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  await new Promise((r) => setTimeout(r, 300)); // slows down password guessing
  const email = (b.email ?? "").trim().toLowerCase();
  const c = email ? (await readCustomers()).find((x) => x.email === email) : undefined;
  if (!c || !(await checkPassword(b.password ?? "", c.passwordHash)))
    return Response.json(
      { error: c && !c.passwordHash ? "This account uses Google, Facebook or mobile sign-in. Use one of those buttons below." : "That email and password don't match." },
      { status: 401 }
    );
  await startSession(c.id);
  return Response.json({ customer: toPublic(c) });
}
