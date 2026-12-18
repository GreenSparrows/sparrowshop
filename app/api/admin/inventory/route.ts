import { readInventory, tx } from "@/lib/content";
import { requireAdmin } from "@/lib/require-admin";
import { normalizeInventory } from "@/data/products";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return Response.json(await readInventory());
}

/** Body: { set: { [stockKey]: number } } — only the keys sent are changed. */
export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as { set?: unknown };
  const changes = normalizeInventory(b.set);
  const inv = await tx((db) => {
    Object.assign(db.inventory, changes);
    return db.inventory;
  }, ["inventory"]);
  return Response.json(inv);
}
