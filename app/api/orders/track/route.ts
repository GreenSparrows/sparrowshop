import { readOrders } from "@/lib/content";
import { cleanPhone } from "@/data/orders";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { orderId?: string; phone?: string };
  await new Promise((r) => setTimeout(r, 300)); // slows down guessing
  const id = (b.orderId ?? "").trim().toUpperCase();
  const o = (await readOrders()).find((x) => x.id === id && x.customer.phone === cleanPhone(b.phone ?? ""));
  if (!o) return Response.json({ error: "No order matches that order number and mobile number." }, { status: 404 });
  return Response.json({ url: `/orders/${o.id}?key=${o.accessKey}` });
}
