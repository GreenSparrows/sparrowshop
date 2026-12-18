import { tx } from "@/lib/content";
import { deductStock } from "@/lib/shop";
import { notifyOrder } from "@/lib/order-notify";

/** Marks an order paid (from the browser callback or the webhook). Safe to call twice. */
export async function markPaid(match: { orderId?: string; razorpayOrderId?: string }, paymentId: string) {
  const order = await tx((db) => {
    const o = db.orders.find((x) => (match.orderId ? x.id === match.orderId : x.payment.razorpayOrderId === match.razorpayOrderId));
    if (!o) return null;
    if (o.payment.status === "paid") return o;
    o.payment.status = "paid";
    o.payment.razorpayPaymentId = paymentId;
    const at = Date.now();
    if (o.status === "pending_payment" || o.status === "cancelled") {
      // a payment that arrives after the 30-minute hold expired: take the stock again if we can
      const short = o.stockDeducted ? null : deductStock(o, db.inventory);
      o.status = "placed";
      o.history.push({ status: "placed", at, note: short ? `Paid online. Stock conflict on “${short}”, please check.` : "Paid online" });
    }
    return o;
  }, ["orders", "inventory"]);
  // "Order placed" email (sent once, even if the browser and the webhook both confirm)
  if (order?.status === "placed") void notifyOrder(order.id, "placed");
  return order;
}
