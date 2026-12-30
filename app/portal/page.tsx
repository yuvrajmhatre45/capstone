import Link from "next/link";
import { session } from "@/lib/session";
import { rupees } from "@/lib/money";
import Calendar from "@/components/Calendar";
import Icon from "@/components/Icon";
import { register } from "./actions";
import { when } from "./me";

export default async function Overview({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { s, user } = await session();
  const { data: me } = await s.from("patients").select("id,full_name,patient_code").eq("user_id", user.id).maybeSingle();
  const { msg } = await searchParams;
  if (!me) return (<form action={register} className="card w-full max-w-sm mx-auto grid gap-4"><h1 className="text-xl font-semibold">Complete your profile</h1>
    {msg === "invalid" && <p role="alert">Enter your full name and a valid phone number.</p>}
    <label>Full name<input name="name" required className="field" /></label><label>Phone<input name="phone" required className="field" /></label><button className="btn">Save profile</button></form>);
  const [mine, next, unpaid] = await Promise.all([
    s.from("appointments").select("id,starts_at,status").eq("patient_id", me.id).order("starts_at", { ascending: false }).limit(200),
    s.from("appointments").select("starts_at,status").eq("patient_id", me.id).in("status", ["requested","confirmed"]).gte("starts_at", new Date().toISOString()).order("starts_at").limit(1),
    s.from("invoices").select("id,total").eq("patient_id", me.id).eq("status", "unpaid"),
  ]);
  const ids = (unpaid.data ?? []).map(b => b.id);
  const paid = ids.length ? await s.from("payments").select("amount").in("invoice_id", ids) : { data: [], error: null };
  const failed = next.error || unpaid.error || paid.error;
  const due = (unpaid.data ?? []).reduce((a, b) => a + Number(b.total), 0) - (paid.data ?? []).reduce((a, p) => a + Number(p.amount), 0);
  const visit = next.data?.[0];
  return (<>
    <section className="rounded-2xl p-6 text-white bg-gradient-to-r from-blue-700 to-sky-500"><p>Welcome back,</p><h1 className="text-2xl font-bold">{me.full_name} (MA-{me.patient_code})</h1></section>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[["appointments","Book a visit","/portal/appointments"],["records","My records","/portal/records"],["invoices","My bills","/portal/bills"],["assistant","Ask assistant","/assistant"]].map(([icon, text, href]) =>
      <Link key={href} href={href} className="card lift p-4! grid justify-items-center gap-2 text-center font-semibold text-sm"><span className="grid place-items-center size-11 rounded-xl bg-blue-50 text-blue-600"><Icon name={icon} size={22} /></span>{text}</Link>)}</div>
    {failed && <p role="alert">Some details could not be loaded. Refresh the page.</p>}
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card grid gap-2 content-start"><h2 className="text-slate-600">Next appointment</h2>
        <p className="text-xl font-semibold">{failed ? "Unavailable" : visit ? `${when(visit.starts_at)}, ${visit.status}` : "None booked"}</p>
        <Link href="/portal/appointments" className="btn btn-accent justify-self-start">Book or change</Link></section>
      <section className="card grid gap-2 content-start"><h2 className="text-slate-600">Amount due</h2>
        <p className="text-xl font-semibold">{failed ? "Unavailable" : rupees(Math.max(due, 0))}</p>
        <Link href="/portal/bills" className="btn justify-self-start">See bills</Link></section>
    </div>
    <Calendar today={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })} visits={(mine.data ?? []).map(a => ({ id: a.id, status: a.status, title: "Your visit",
      day: new Date(a.starts_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), time: new Date(a.starts_at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }) }))} />
  </>);
}
