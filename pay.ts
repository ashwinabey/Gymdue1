import { createHmac } from "node:crypto";
import { same } from "./auth";
import type { Member, Payment } from "./core";

// Test keys only: this version must never move real money.
export function razorpayKeys() {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  return id?.startsWith("rzp_test_") && secret ? { id, secret } : null;
}

export async function createLink(m: Member, p: Payment, base: string): Promise<string> {
  const k = razorpayKeys()!;
  const res = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Basic " + Buffer.from(`${k.id}:${k.secret}`).toString("base64"),
    },
    body: JSON.stringify({
      amount: p.amount * 100,
      currency: "INR",
      reference_id: p.id,
      description: `${m.plan_name} renewal for ${m.name}`,
      customer: { name: m.name, contact: "+" + m.phone },
      callback_url: `${base}/pay/${m.pay_token}/done`,
      callback_method: "get",
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.description || "Razorpay error");
  return data.short_url;
}

export function validSignature(payload: string, signature: string, secret: string) {
  return same(createHmac("sha256", secret).update(payload).digest("hex"), signature);
}
