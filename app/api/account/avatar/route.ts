import { randomBytes } from "crypto";
import { deleteMedia, saveMedia, tx } from "@/lib/content";
import { sessionCustomerId } from "@/lib/customer-auth";
import { MIME, SAFE_NAME } from "@/lib/media";

const MAX_BYTES = 3 * 1024 * 1024;

/** Removes the customer's previous photo file, if it was one we uploaded. */
async function removeOld(url?: string) {
  const name = url?.startsWith("/api/media/avatar-") ? url.split("/").pop()! : "";
  if (name && SAFE_NAME.test(name)) await deleteMedia(name).catch(() => undefined);
}

/** Upload or replace the signed-in customer's profile photo (form field "file"). */
export async function POST(req: Request) {
  const id = await sessionCustomerId();
  if (!id) return Response.json({ error: "Please sign in." }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return Response.json({ error: "No photo received." }, { status: 400 });
  const ext = Object.keys(MIME).find((k) => MIME[k] === file.type && k !== "gif");
  if (!ext) return Response.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 415 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Photos must be under 3 MB." }, { status: 413 });

  const name = `avatar-${id.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 30)}-${randomBytes(4).toString("hex")}.${ext === "jpeg" ? "jpg" : ext}`;
  await saveMedia(name, file.type, Buffer.from(await file.arrayBuffer()));
  const url = `/api/media/${name}`;

  const previous = await tx((db) => {
    const c = db.customers.find((x) => x.id === id);
    if (!c) return null;
    const old = c.avatar;
    c.avatar = url;
    return { old };
  }, ["customers"]);
  if (!previous) {
    await removeOld(url);
    return Response.json({ error: "Account not found." }, { status: 404 });
  }
  await removeOld(previous.old);
  return Response.json({ avatar: url });
}

/** Remove the profile photo. */
export async function DELETE() {
  const id = await sessionCustomerId();
  if (!id) return Response.json({ error: "Please sign in." }, { status: 401 });
  const old = await tx((db) => {
    const c = db.customers.find((x) => x.id === id);
    const prev = c?.avatar;
    if (c) delete c.avatar;
    return prev;
  }, ["customers"]);
  await removeOld(old);
  return Response.json({ ok: true });
}
