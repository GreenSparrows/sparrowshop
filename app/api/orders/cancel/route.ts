import { tx } from "@/lib/content";
import { restock } from "@/lib/shop";
import { notifyOrder } from "@/lib/order-notify";

const CANCELLABLE = new Set(["pending_payment", "placed", "confirmed"]);

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { orderId?: string; key?: string; reason?: string };
  const res = await tx((db) => {
    const o = db.orders.find((x) => x.id === b.orderId && x.accessKey === b.key);
    if (!o) return { error: "Order not found.", status: 404 };
    if (!CANCELLABLE.has(o.status)) return { error: "This order has already been packed or shipped, so it can't be cancelled here. Please contact us.", status: 409 };
    restock(o, db.inventory);
    o.status = "cancelled";
    if (o.payment.status === "pending") o.payment.status = "failed";
    o.history.push({ status: "cancelled", at: Date.now(), note: `Cancelled by customer${b.reason ? `: ${String(b.reason).slice(0, 200)}` : ""}` });
    return { ok: true, refund: o.payment.status === "paid" };
  }, ["orders", "inventory"]);
  if ("error" in res) return Response.json({ error: res.error }, { status: res.status });
  void notifyOrder(b.orderId!, "cancelled");
  return Response.json(res);
}
