// Records payments even if the patient closes the browser. Subscribe this URL to payment.captured and refund.processed.
import { onlinePayEnabled, recordPayment, recordRefund, signed } from "@/lib/razorpay";

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !onlinePayEnabled()) return new Response("Not configured", { status: 503 });
  const body = await req.text(); // the signature covers the raw bytes
  if (!signed(body, req.headers.get("x-razorpay-signature") ?? "", secret)) return new Response("Bad signature", { status: 400 });
  let event: any;
  try { event = JSON.parse(body); } catch { return new Response("Bad body", { status: 400 }); }
  const id = (kind: string) => String(event.payload?.[kind]?.entity?.id);
  try {
    if (event.event === "payment.captured") await recordPayment(id("payment"));
    else if (event.event === "refund.processed") await recordRefund(id("refund"));
    else return new Response("Ignored");
  } catch { return new Response("Try again", { status: 500 }); }
  return new Response("OK");
}
