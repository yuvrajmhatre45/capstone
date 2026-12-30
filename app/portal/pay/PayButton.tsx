"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { confirmPayment, createOrder } from "./actions";

const load = () => new Promise<boolean>(done => {
  if ((window as any).Razorpay) return done(true);
  const el = document.createElement("script");
  el.src = "https://checkout.razorpay.com/v1/checkout.js";
  el.onload = () => done(true); el.onerror = () => { el.remove(); done(false); };
  document.body.appendChild(el);
});

export default function PayButton({ invoiceId }: { invoiceId: string }) {
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const router = useRouter();
  async function pay() {
    setBusy(true); setMsg("");
    try {
      const order = await createOrder(invoiceId);
      if ("error" in order) return setMsg(order.error!);
      if (!(await load())) return setMsg("Could not load the payment window.");
      new (window as any).Razorpay({
        key: order.key, order_id: order.orderId, amount: order.amount, currency: "INR", name: "MediAssist AI",
        handler: async (r: any) => {
          const ok = await confirmPayment(r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature);
          setMsg(ok ? "Payment received." : "Payment is not confirmed yet. Do not pay again; check later or ask the billing desk.");
          router.refresh();
        },
      }).open();
    } catch { setMsg("Could not start the payment. Try again."); }
    finally { setBusy(false); }
  }
  return (<span className="inline-block"><button type="button" onClick={pay} disabled={busy} className="btn">{busy ? "Starting..." : "Pay online"}</button>
    {msg && <span role="status" className="block">{msg}</span>}</span>);
}
