import { notFound } from "next/navigation";
import PrintButton from "../../PrintButton";
import { hospital, istDate, rupees, shortId } from "@/lib/money";
import { session } from "@/lib/session";

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { s, role } = await session();
  if (!["super_admin","admin","billing","patient"].includes(role)) notFound();
  const { id } = await params;
  const { data: p } = await s.from("payments").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();
  const { data: inv } = await s.from("invoices").select("id,patient_id").eq("id", p.invoice_id).maybeSingle();
  const { data: patient } = inv ? await s.from("patients").select("full_name,patient_code").eq("id", inv.patient_id).maybeSingle() : { data: null };
  if (!inv) notFound();
  return (<main className="max-w-md mx-auto my-4 bg-white p-6 grid gap-3 print:my-0 print:p-0">
    <h1 className="text-2xl font-semibold">{hospital()}</h1>
    <h2 className="font-semibold border-b pb-2">{p.refund_of ? "Refund note" : "Payment receipt"} {shortId(p.id)}</h2>
    <p>Date: {istDate(p.paid_at)}</p>
    <p>{p.refund_of ? "Refunded to" : "Received from"}: {patient?.full_name} (MA-{patient?.patient_code})</p>
    <p>Amount: <strong>{rupees(Math.abs(Number(p.amount)))}</strong></p>
    <p>Method: {p.method}{p.gateway_ref ? `, reference ${p.gateway_ref}` : ""}</p>
    <p>For invoice {shortId(inv.id)}</p>
    <PrintButton />
    <a className="underline print:hidden" href={role === "patient" ? "/portal/bills" : "/dashboard/invoices"}>Back to bills</a>
  </main>);
}
