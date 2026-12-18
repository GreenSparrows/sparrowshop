import { randomBytes } from "crypto";
import type { Order } from "@/data/orders";
import type { StoreContent } from "@/data/products";

/** A made-up order from the first products in the catalogue, for email previews before any real order exists */
export function sampleOrder(content: StoreContent): Order {
  const items = content.products.slice(0, 2).map((p, i) => ({
    productId: p.id,
    title: p.title,
    variantLabel: p.variants[0] ? p.variants[0].values.join(" · ") : "",
    image: p.image,
    category: p.category,
    price: p.variants[0]?.price ?? p.price,
    mrp: p.variants[0]?.mrp ?? p.mrp,
    qty: i + 1,
  }));
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const mrpTotal = items.reduce((s, i) => s + i.mrp * i.qty, 0);
  const shipping = subtotal >= content.settings.freeShippingAbove ? 0 : content.settings.shippingFee;
  return {
    id: "AUR-SAMPLE",
    accessKey: randomBytes(6).toString("hex"),
    createdAt: Date.now(),
    customer: { name: "Anjali Menon", phone: "9876543210", email: "" },
    address: { name: "Anjali Menon", phone: "9876543210", line1: "12/345, Rose Villa", line2: "MG Road", landmark: "Near Metro", city: "Kochi", state: "Kerala", pincode: "682016" },
    items,
    mrpTotal,
    subtotal,
    couponCode: "WELCOME10",
    couponDiscount: Math.min(100, Math.round(subtotal * 0.1)),
    shipping,
    codFee: 0,
    total: subtotal - Math.min(100, Math.round(subtotal * 0.1)) + shipping,
    payment: { method: "razorpay", status: "paid" },
    status: "placed",
    history: [],
    tracking: { courier: "Delhivery", number: "DLV123456789IN", url: "https://www.delhivery.com/" },
    stockDeducted: true,
  };
}
