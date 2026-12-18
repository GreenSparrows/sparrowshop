import { requireAdmin } from "@/lib/require-admin";
import { readContent, readOrders } from "@/lib/content";
import { EMAIL_STATUSES, orderEmail, type EmailStatus } from "@/lib/order-email";
import { sampleOrder } from "@/lib/sample-order";

/** Admin → Settings → Order emails → Preview: shows an email in the browser */
export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const url = new URL(req.url);
  const status = (EMAIL_STATUSES as readonly string[]).includes(url.searchParams.get("status") ?? "") ? (url.searchParams.get("status") as EmailStatus) : "placed";
  const [content, orders] = await Promise.all([readContent(), readOrders()]);
  const order = orders.find((o) => o.id === url.searchParams.get("order")) ?? orders.find((o) => o.items.length) ?? sampleOrder(content);
  const { html } = orderEmail(order, status, { appearance: content.appearance, settings: content.settings });
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
