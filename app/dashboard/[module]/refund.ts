"use server";
import { redirect } from "next/navigation";
import { session } from "@/lib/session";
import { onlinePayEnabled, razorpay, recordRefund } from "@/lib/razorpay";

const back = (msg: string): never => redirect(`/dashboard/payments?notice=${encodeURIComponent(msg)}`);

// Refunds whatever is left of one online payment. Money leaves the hospital: admins only.
export async function refund(id: string) {
  const { s, user, role } = await session();
  if (!["admin","super_admin"].includes(role)) back("Only an admin can refund.");
  if (!onlinePayEnabled()) back("Online payment is not set up.");
  const { data: p } = await s.from("payments").select("id,amount,gateway_ref,refund_of").eq("id", id).maybeSingle();
  const { data: done, error } = await s.from("payments").select("amount").eq("refund_of", id);
  if (!p || error || p.refund_of || !/^pay_[A-Za-z0-9]+$/.test(p.gateway_ref ?? "")) back("This payment cannot be refunded here.");
  const paise = Math.round(Number(p!.amount) * 100) + (done ?? []).reduce((a, r) => a + Math.round(Number(r.amount) * 100), 0);
  if (paise <= 0) back("This payment is already refunded.");
  let msg: string;
  try {
    // the same key on a repeat click returns the same refund instead of making another
    const r = await razorpay(`payments/${p!.gateway_ref}/refund`, { amount: paise, notes: { requested_by: user.id } },
      { "X-Refund-Idempotency": `refund-${p!.gateway_ref}-${paise}` });
    const status = await recordRefund(String(r.id));
    msg = status === "processed" ? "Refunded. The money can take some days to reach the patient."
      : status === "failed" ? "Razorpay says the refund failed. Check the Razorpay dashboard."
      : "Refund requested, not yet processed. It will appear here when Razorpay confirms it.";
  } catch { msg = "Could not confirm the refund. Check the Razorpay dashboard before doing anything else."; }
  back(msg);
}
