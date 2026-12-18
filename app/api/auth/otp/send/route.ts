import { PHONE_RE, cleanPhone } from "@/data/orders";
import { OtpError, sendOtp } from "@/lib/social-auth";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { phone?: string };
  const phone = cleanPhone(b.phone ?? "");
  if (!PHONE_RE.test(phone)) return Response.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
  try {
    const r = await sendOtp(phone);
    return Response.json({ ok: true, ...r });
  } catch (e) {
    if (e instanceof OtpError) return Response.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
