import { tx } from "@/lib/content";
import { sessionCustomerId } from "@/lib/customer-auth";
import { addressErrors, cleanAddress, type Address } from "@/data/orders";

/** Replace the signed-in customer's saved addresses (max 5). */
export async function PUT(req: Request) {
  const id = await sessionCustomerId();
  if (!id) return Response.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { addresses?: Partial<Address>[] };
  const list = (Array.isArray(b.addresses) ? b.addresses : []).slice(0, 5).map(cleanAddress);
  if (list.some((a) => Object.keys(addressErrors(a)).length)) return Response.json({ error: "Please check the address." }, { status: 400 });
  await tx((db) => {
    const c = db.customers.find((x) => x.id === id);
    if (c) c.addresses = list;
  }, ["customers"]);
  return Response.json({ addresses: list });
}
