import { readOrders } from "@/lib/content";
import { currentCustomer, toPublic } from "@/lib/customer-auth";
import { ORDER_STATUS_LABEL } from "@/data/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const c = await currentCustomer();
  if (!c) return Response.json({ customer: null });
  const orders = (await readOrders())
    .filter((o) => o.customerId === c.id || (o.customer.email && o.customer.email === c.email))
    .map((o) => ({
      id: o.id,
      url: `/orders/${o.id}?key=${o.accessKey}`,
      createdAt: o.createdAt,
      total: o.total,
      status: o.status,
      statusLabel: ORDER_STATUS_LABEL[o.status],
      items: o.items.map((i) => ({ title: i.title, image: i.image, category: i.category, qty: i.qty, variantLabel: i.variantLabel })),
    }));
  return Response.json({ customer: toPublic(c), orders });
}
