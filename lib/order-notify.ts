import { readContent, readOrders, tx } from "@/lib/content";
import { sendMail, type SendResult } from "@/lib/mailer";
import { isEmailStatus, orderEmail } from "@/lib/order-email";
import { EMAIL_RE, type OrderStatus } from "@/data/orders";

/**
 * Emails the customer about their order's new status and notes it on the
 * order. Never throws: a mail problem must not break checkout or the admin.
 */
export async function notifyOrder(orderId: string, status: OrderStatus): Promise<SendResult | null> {
  try {
    if (!isEmailStatus(status)) return null;
    const [content, orders] = await Promise.all([readContent(), readOrders()]);
    if (!content.settings.orderEmails) return null;
    const order = orders.find((o) => o.id === orderId);
    const to = order?.customer.email?.trim();
    if (!order || !to || !EMAIL_RE.test(to)) return null;
    // the same status email only once (e.g. a payment confirmed by both browser and webhook)
    if (order.emails?.some((e) => e.status === status && e.ok)) return null;

    const mail = orderEmail(order, status, { appearance: content.appearance, settings: content.settings });
    const res = await sendMail({ to, ...mail, tag: `${order.id}-${status}` });
    await tx((db) => {
      const o = db.orders.find((x) => x.id === orderId);
      if (!o) return;
      o.emails = [...(o.emails ?? []), { status, at: Date.now(), ok: res.ok, via: res.via, error: res.error?.slice(0, 300) }].slice(-20);
    }, ["orders"]);
    return res;
  } catch (e) {
    console.error("[email] order email failed", e);
    return null;
  }
}
