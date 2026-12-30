import { notFound } from "next/navigation";
import PrintButton from "../../PrintButton";
import { hospital, istDate, rupees, shortId } from "@/lib/money";
import { session } from "@/lib/session";

export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  const { s, role } = await session();
  if (!["super_admin","admin","billing","patient"].includes(role)) notFound();
  const { id } = await params;
  // RLS: patients get only their own rows
  const { data: inv } = await s.from("invoices").select("*").eq("id", id).maybeSingle();
  if (!inv) notFound();
  const [{ data: patient }, { data: payments, error }] = await Promise.all([
    s.from("patients").select("full_name,patient_code,phone").eq("id", inv.patient_id).maybeSingle(),
    s.from("payments").select("id,amount,method,paid_at").eq("invoice_id", id).order("paid_at"),
  ]);
  if (error) throw new Error("Payments could not be loaded");
  const paid = (payments ?? []).reduce((a, p) => a + Number(p.amount), 0);
  return (<main className="max-w-2xl mx-auto my-4 bg-white p-6 grid gap-4 print:my-0 print:p-0">
    <header className="flex justify-between gap-3 border-b pb-3"><h1 className="text-2xl font-semibold">{hospital()}</h1>
      <p className="text-right">Invoice {shortId(inv.id)}<br />{istDate(inv.created_at)}</p></header>
    <p>Billed to: {patient?.full_name} (MA-{patient?.patient_code}){patient?.phone ? `, ${patient.phone}` : ""}</p>
    <table className="w-full text-left"><thead><tr className="border-b"><th className="py-1">Description</th></tr></thead>
      <tbody>{(Array.isArray(inv.items) ? inv.items : []).map((x: any, i: number) => <tr key={i}><td className="py-1">{x.description}</td></tr>)}</tbody></table>
    <dl className="grid grid-cols-2 border-t pt-3 [&>dd]:text-right">
      <dt>Total</dt><dd>{rupees(inv.total)}</dd><dt>Paid</dt><dd>{rupees(paid)}</dd>
      <dt className="font-semibold">{paid > Number(inv.total) ? "Overpaid" : "Balance due"}</dt><dd className="font-semibold">{rupees(Math.abs(Number(inv.total) - paid))}</dd>
    </dl>
    {!!payments?.length && <section><h2 className="font-semibold">Payments</h2>{payments.map(p => <p key={p.id} className="border-t py-1">
      {istDate(p.paid_at)}: {Number(p.amount) < 0 ? `refund of ${rupees(-p.amount)}` : rupees(p.amount)} by {p.method} <a className="underline print:hidden" href={`/receipt/${p.id}`}>{Number(p.amount) < 0 ? "Refund note" : "Receipt"}</a></p>)}</section>}
    <PrintButton />
    <a className="underline print:hidden" href={role === "patient" ? "/portal/bills" : "/dashboard/invoices"}>Back to bills</a>
  </main>);
}
