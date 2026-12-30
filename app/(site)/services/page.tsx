import Link from "next/link";
const services = [
  ["Appointments", "Request a time within a doctor's listed hours. The front desk confirms it."],
  ["Doctor's notes and prescriptions", "Read them in your account after your visit."],
  ["Lab reports", "Open reports your doctor uploads, through private links."],
  ["Billing", "View invoices, payments and receipts."],
  ["Help assistant", "Ask about your appointments and bills. It does not give medical advice."],
];
export default function Services() {
  return (<div className="max-w-5xl mx-auto px-5 py-10 grid gap-5">
    <h1 className="text-3xl font-bold">Online services</h1>
    <div className="grid gap-4 md:grid-cols-2">{services.map(([t, d]) => <div key={t} className="card"><h2 className="font-semibold">{t}</h2><p className="text-slate-600 mt-1">{d}</p></div>)}</div>
    <Link href="/signup" className="btn btn-accent justify-self-start">Create your account</Link>
  </div>);
}
