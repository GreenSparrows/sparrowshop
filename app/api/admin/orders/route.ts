import { tx } from "@/lib/content";
import { requireAdmin } from "@/lib/require-admin";
import { expireUnpaid } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const orders = await tx((db) => {
    expireUnpaid(db.orders, db.inventory);
    return db.orders;
  }, ["orders", "inventory"]);
  return Response.json(orders);
}
