import { createHmac, timingSafeEqual } from "crypto";

/**
 * Razorpay over plain HTTPS — no SDK needed.
 * Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local
 * (test keys start with rzp_test_, live keys with rzp_live_).
 */
export const razorpayKeys = () => {
  const id = process.env.RAZORPAY_KEY_ID ?? "";
  const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
  return id && secret ? { id, secret, test: id.startsWith("rzp_test_") } : null;
};

export async function createRazorpayOrder(amountRupees: number, receipt: string, notes: Record<string, string>) {
  const keys = razorpayKeys();
  if (!keys) throw new Error("Razorpay keys are not set");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keys.id}:${keys.secret}`).toString("base64"),
    },
    body: JSON.stringify({ amount: Math.round(amountRupees * 100), currency: "INR", receipt, notes }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
  if (!res.ok || !data.id) throw new Error(data.error?.description || `Razorpay error ${res.status}`);
  return data.id;
}

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Checks the signature Razorpay returns to the browser after payment. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const keys = razorpayKeys();
  if (!keys || !signature) return false;
  const expected = createHmac("sha256", keys.secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

/** Checks the X-Razorpay-Signature header on webhooks (RAZORPAY_WEBHOOK_SECRET). */
export function verifyWebhookSignature(body: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  return safeEqual(expected, signature);
}
