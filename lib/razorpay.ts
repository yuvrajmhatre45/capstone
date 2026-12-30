// Server only. Needs the secret key and the Supabase service role key; neither is NEXT_PUBLIC.
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const onlinePayEnabled = () =>
  !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY);

export function signed(data: string, signature: string, secret: string) {
  const want = Buffer.from(createHmac("sha256", secret).update(data).digest("hex"));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
}

export async function razorpay(path: string, body?: unknown, extra: Record<string, string> = {}) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json", ...extra },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Razorpay request failed (${res.status})`);
  return res.json();
}

const service = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

// Trusts only what Razorpay itself returns: status, amount, and which invoice the order was for.
// Safe to call twice (browser and webhook): gateway_ref is unique.
export async function recordPayment(paymentId: string) {
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) return false;
  const p = await razorpay(`payments/${paymentId}`);
  // "refunded" means it was captured first, and the money still has to appear before its refund
  if (!["captured","refunded"].includes(p.status) || p.currency !== "INR" || !p.order_id) return false;
  const order = await razorpay(`orders/${p.order_id}`);
  const invoice = order.notes?.invoice_id;
  if (!invoice) return false;
  const { error } = await service().from("payments").insert({ invoice_id: invoice, amount: p.amount / 100, method: String(p.method), gateway_ref: p.id });
  if (error && error.code !== "23505") throw new Error(error.message);
  return true;
}

// Records a refund only once Razorpay says it is processed. Returns the status it saw.
export async function recordRefund(refundId: string): Promise<string> {
  if (!/^rfnd_[A-Za-z0-9]+$/.test(refundId)) return "unknown";
  const r = await razorpay(`refunds/${refundId}`);
  if (r.status !== "processed") return String(r.status);
  if (!(await recordPayment(r.payment_id))) return "unknown"; // not a payment of this app
  const db = service();
  const { data: original, error: missing } = await db.from("payments").select("id,invoice_id,method").eq("gateway_ref", r.payment_id).single();
  if (missing) throw new Error(missing.message);
  const by = r.notes?.requested_by;
  const { error } = await db.from("payments").insert({ invoice_id: original.invoice_id, amount: -r.amount / 100, method: original.method,
    gateway_ref: r.id, refund_of: original.id, refunded_by: /^[0-9a-f-]{36}$/.test(by) ? by : null });
  if (error && error.code !== "23505") throw new Error(error.message);
  return "processed";
}
