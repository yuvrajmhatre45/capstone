import { istDate, rupees } from "@/lib/money";
import { onlinePayEnabled } from "@/lib/razorpay";
import PayButton from "../pay/PayButton";
import { patient } from "../me";

export default async function Bills() {
  const { s, me } = await patient();
  const [bills, receipts] = await Promise.all([
    s.from("invoices").select("id,total,status,created_at").eq("patient_id", me.id).order("created_at", { ascending: false }),
    s.from("receipts").select("id,receipt_no,receipt_date,total,image_path").eq("patient_id", me.id).eq("status", "verified"),
  ]);
  const scans = await Promise.all((receipts.data ?? []).map(async r => ({ ...r, url: (await s.storage.from("documents").createSignedUrl(r.image_path, 600, { download: true })).data?.signedUrl })));
  const online = onlinePayEnabled();
  return (<>
    <h1 className="text-2xl font-semibold">Bills</h1>
    {!online && <p className="notice">Online payment is not set up. Pay at the billing desk.</p>}
    <section className="card">
      {bills.error ? <p role="alert">Could not load your bills.</p> : bills.data?.length ? bills.data.map(b => <div key={b.id} className="border-b py-3 grid gap-1 justify-items-start">
        <span><strong>{rupees(b.total)}</strong> on {istDate(b.created_at)}, {b.status}</span>
        <a className="underline" href={`/invoice/${b.id}`}>View, print and receipts</a>
        {online && b.status === "unpaid" && <PayButton invoiceId={b.id} />}
      </div>) : <p>No bills yet.</p>}
    </section>
    {!!scans.length && <section className="card"><h2 className="font-semibold">Scanned receipts</h2>
      {scans.map(r => <p key={r.id} className="border-t py-2"><a className="underline" href={r.url}>Download {r.receipt_no ?? "receipt"}</a> {r.receipt_date} {r.total != null && rupees(r.total)}</p>)}
    </section>}
  </>);
}
