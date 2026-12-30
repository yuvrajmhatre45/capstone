"use server";
import { revalidatePath } from "next/cache";
import { session } from "@/lib/session";
import { onlinePayEnabled, razorpay, recordPayment, signed } from "@/lib/razorpay";

export async function createOrder(invoiceId: string) {
  const { s, role } = await session();
  if (role !== "patient" || !onlinePayEnabled()) return { error: "Online payment is not available." };
  // RLS limits this to the patient's own invoice; the amount never comes from the browser.
  const { data: inv } = await s.from("invoices").select("id,total,status").eq("id", invoiceId).maybeSingle();
  const { data: paid, error } = await s.from("payments").select("amount").eq("invoice_id", invoiceId);
  if (!inv || error || inv.status === "paid") return { error: "This bill cannot be paid online." };
  const amount = Math.round(Number(inv.total) * 100) - (paid ?? []).reduce((a, p) => a + Math.round(Number(p.amount) * 100), 0);
  if (amount < 100) return { error: "Nothing to pay online. The minimum is ₹1." };
  try {
    const order = await razorpay("orders", { amount, currency: "INR", receipt: inv.id, notes: { invoice_id: inv.id } });
    return { orderId: String(order.id), amount, key: process.env.RAZORPAY_KEY_ID! };
  } catch { return { error: "Could not start the payment. Try again later." }; }
}

export async function confirmPayment(orderId: string, paymentId: string, signature: string) {
  const { role } = await session();
  if (role !== "patient" || !onlinePayEnabled() || !signed(`${orderId}|${paymentId}`, signature, process.env.RAZORPAY_KEY_SECRET!)) return false;
  try {
    const ok = await recordPayment(paymentId);
    if (ok) revalidatePath("/portal", "layout");
    return ok;
  } catch { return false; }
}
