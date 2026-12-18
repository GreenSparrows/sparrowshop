import { requireAdmin } from "@/lib/require-admin";
import { readContent, readOrders } from "@/lib/content";
import { sendMail } from "@/lib/mailer";
import { EMAIL_STATUSES, orderEmail, type EmailStatus } from "@/lib/order-email";
import { sampleOrder } from "@/lib/sample-order";
import { EMAIL_RE } from "@/data/orders";

/** Sends one sample order email to the address the admin typed */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as { to?: string; status?: string };
  const to = String(b.to ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(to)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  const status: EmailStatus = (EMAIL_STATUSES as readonly string[]).includes(b.status ?? "") ? (b.status as EmailStatus) : "shipped";
  const [content, orders] = await Promise.all([readContent(), readOrders()]);
  const order = orders.find((o) => o.items.length) ?? sampleOrder(content);
  const mail = orderEmail(order, status, { appearance: content.appearance, settings: content.settings });
  const res = await sendMail({ to, subject: `[Test] ${mail.subject}`, html: mail.html, text: mail.text, tag: `test-${status}` });
  if (!res.ok) return Response.json({ error: res.error || "Couldn't send the email." }, { status: 502 });
  return Response.json(res);
}
