import Link from "next/link";
import { hospital } from "@/lib/money";

const features = [
  ["Book appointments", "Choose a doctor and a time, then change or cancel it online."],
  ["Your records", "See prescriptions, medical notes and lab reports your doctor adds."],
  ["Bills and receipts", "Check what is due and print invoices and receipts."],
];
export default function Home() {
  return (<>
    <section className="bg-gradient-to-br from-blue-800 to-sky-500 text-white">
      <div className="max-w-5xl mx-auto px-5 py-14 md:py-24 grid gap-5 justify-items-start">
        <h1 className="text-3xl md:text-5xl font-bold max-w-2xl">Your care at {hospital()}, in one place</h1>
        <p className="max-w-xl text-lg text-blue-50">Book visits, read your reports and keep track of bills from your phone or computer.</p>
        <p className="flex flex-wrap gap-3"><Link href="/signup" className="btn bg-white! text-[#0b2346]!">Register as a patient</Link><Link href="/dashboard" className="btn border border-white">Sign in</Link></p>
      </div>
    </section>
    <section className="max-w-5xl mx-auto px-5 py-10 grid gap-4 md:grid-cols-3">
      {features.map(([title, text]) => <div key={title} className="card"><h2 className="font-semibold text-lg">{title}</h2><p className="text-slate-600 mt-1">{text}</p></div>)}
    </section>
  </>);
}
