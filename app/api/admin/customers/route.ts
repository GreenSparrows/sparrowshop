import { readCustomers, readOrders } from "@/lib/content";
import { requireAdmin } from "@/lib/require-admin";
import { toPublic } from "@/lib/customer-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const [customers, orders] = await Promise.all([readCustomers(), readOrders()]);
  return Response.json(
    customers.map((c) => {
      const mine = orders.filter((o) => o.customerId === c.id && o.status !== "cancelled" && o.status !== "pending_payment");
      return { ...toPublic(c), orderCount: mine.length, spent: mine.reduce((s, o) => s + o.total, 0) };
    })
  );
}
