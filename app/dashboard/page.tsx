import Link from "next/link";
import Chart from "./Chart";
import Calendar from "@/components/Calendar";
import Icon from "@/components/Icon";
import { all } from "@/lib/all";
import { access, label } from "@/lib/modules";
import { session } from "@/lib/session";
import { rupees } from "@/lib/money";
import { redirect } from "next/navigation";

const TZ = "Asia/Kolkata";
const istDay = (offset = 0) => new Date(Date.now() + offset * 864e5).toLocaleDateString("en-CA", { timeZone: TZ });
const istOf = (v: string) => new Date(v).toLocaleDateString("en-CA", { timeZone: TZ });
const start = (day: string) => `${day}T00:00:00+05:30`;
const short = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const sum = (rows: { amount: unknown }[]) => Math.round(rows.reduce((a, p) => a + Number(p.amount), 0) * 100) / 100;

export default async function Dashboard() {
  const { s, user, role } = await session();
  if (role === "patient") redirect("/portal");
  const can = (m: string) => !!access[role]?.includes(m);
  const boss = ["super_admin", "admin"].includes(role);
  const none = Promise.resolve({ data: [] as any[], error: null });
  const today = istDay(), soon = istDay(30);

  // Each role loads only what it may open; row level security enforces the same on the database.
  const [me, patients, appts, pay, invoices, beds, stock, meds, labs] = await Promise.all([
    s.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    can("patients") ? all((a, b) => s.from("patients").select("id,patient_code,full_name,created_at").order("id").range(a, b)) : none,
    can("appointments") ? all((a, b) => s.from("appointments").select("id,patient_id,doctor_id,starts_at,status").gte("starts_at", start(istDay(-93))).lt("starts_at", start(istDay(93))).order("starts_at").order("id").range(a, b)) : none,
    can("payments") ? all((a, b) => s.from("payments").select("amount,paid_at,method").gte("paid_at", start(istDay(-29))).order("id").range(a, b)) : none,
    can("invoices") ? all((a, b) => s.from("invoices").select("id").eq("status", "unpaid").order("id").range(a, b)) : none,
    can("hospital_beds") ? all((a, b) => s.from("hospital_beds").select("ward,occupied").order("id").range(a, b)) : none,
    boss ? all((a, b) => s.from("pharmacy_inventory").select("id,medicine_id,quantity,reorder_level,expiry").order("expiry").order("id").range(a, b)) : none,
    boss ? all((a, b) => s.from("medicines").select("id,name").order("id").range(a, b)) : none,
    can("laboratory_tests") ? all((a, b) => s.from("laboratory_tests").select("id,status").order("id").range(a, b)) : none,
  ]);
  if ([patients, appts, pay, invoices, beds, stock, meds, labs].some(r => r.error)) throw new Error("Dashboard data could not be loaded");

  const names = new Map((patients.data as any[]).map(p => [p.id, p.full_name]));
  const live = (appts.data as any[]).filter(a => a.status !== "cancelled");
  const on = (day: string) => live.filter(a => istOf(a.starts_at) === day).length;
  const revenue = (day: string) => sum((pay.data as any[]).filter(p => istOf(p.paid_at) === day));
  const change = (now: number, before: number, money = false) => now === before ? "Same as yesterday" : `${now > before ? "▲" : "▼"} ${money ? rupees(Math.abs(now - before)) : Math.abs(now - before)} from yesterday`;

  const stats: { icon: string; title: string; value: string | number; note: string; href: string }[] = [
    ...(can("appointments") ? [{ icon: "appointments", title: "Appointments today", value: on(today), note: change(on(today), on(istDay(-1))), href: "/dashboard/appointments" }] : []),
    ...(can("patients") ? [{ icon: "patients", title: "Patients", value: patients.data.length, note: `${(patients.data as any[]).filter(p => istOf(p.created_at) === today).length} registered today`, href: "/dashboard/patients" }] : []),
    ...(can("payments") ? [{ icon: "money", title: "Revenue today", value: rupees(revenue(today)), note: change(revenue(today), revenue(istDay(-1)), true), href: "/dashboard/payments" }] : []),
    ...(can("invoices") ? [{ icon: "invoices", title: "Pending bills", value: invoices.data.length, note: "Waiting for payment", href: "/dashboard/invoices" }] : []),
    ...(can("hospital_beds") ? [{ icon: "hospital_beds", title: "Available beds", value: (beds.data as any[]).filter(b => !b.occupied).length, note: `of ${beds.data.length} beds`, href: "/dashboard/hospital_beds" }] : []),
    ...(can("laboratory_tests") ? [{ icon: "laboratory_tests", title: "Lab tests open", value: (labs.data as any[]).filter(t => t.status !== "completed").length, note: `of ${labs.data.length} tests`, href: "/dashboard/laboratory_tests" }] : []),
  ];

  const visits = (appts.data as any[]).map(a => ({ id: a.id, day: istOf(a.starts_at), time: new Date(a.starts_at).toLocaleTimeString("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit" }), title: names.get(a.patient_id) ?? "Patient", status: a.status }));
  const todays = visits.filter(v => v.day === today);
  const money = Array.from({ length: 30 }, (_, i) => istDay(i - 29)).map(d => ({ label: short(d), value: revenue(d) }));
  const coming = [0,1,2,3,4,5,6].map(o => ({ label: short(istDay(o)), value: on(istDay(o)) }));
  const statuses = ["requested","confirmed","completed","cancelled"].map(x => ({ label: label(x), value: (appts.data as any[]).filter(a => a.status === x && istOf(a.starts_at) >= istDay(-30)).length })).filter(x => x.value);
  const methods = [...new Set((pay.data as any[]).map(p => p.method as string))].map(m => ({ label: m, value: sum((pay.data as any[]).filter(p => p.method === m)) })).filter(x => x.value > 0);
  const wards = [...new Set((beds.data as any[]).map(b => b.ward as string))].sort().map(w => ({ label: `Ward ${w}`, value: (beds.data as any[]).filter(b => b.ward === w && b.occupied).length }));
  const alerts = (stock.data as any[]).filter(x => x.quantity <= x.reorder_level || x.expiry <= soon).map(x => ({ id: x.id, name: (meds.data as any[]).find(m => m.id === x.medicine_id)?.name ?? "Unknown",
    why: [x.expiry < today ? `expired ${x.expiry}` : x.expiry <= soon ? `expires ${x.expiry}` : "", x.quantity <= x.reorder_level ? `${x.quantity} left (reorder at ${x.reorder_level})` : ""].filter(Boolean).join(", ") }));
  const recent = [...(patients.data as any[])].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
  const hour = Number(new Date().toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }));
  const quick = ["patients","appointments","admissions","prescriptions","medical_records","laboratory_tests","invoices","receipts","pharmacy_inventory"].filter(can).slice(0, 6);

  return (<>
    <section className="rounded-2xl p-6 text-white bg-gradient-to-r from-blue-700 to-sky-500 flex flex-wrap items-center justify-between gap-4">
      <div><p>{hour < 12 ? "Good morning," : hour < 17 ? "Good afternoon," : "Good evening,"}</p><h1 className="text-3xl font-bold">{me.data?.full_name || label(role)}</h1>
        <p className="text-blue-50 mt-1">{new Date().toLocaleDateString("en-IN", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p></div>
      <Link href="/assistant" className="btn bg-white! text-blue-700! flex! items-center gap-2"><Icon name="assistant" />Ask the assistant</Link>
    </section>

    <div className="grid gap-4 grid-cols-2 xl:grid-cols-5">
      {stats.map(x => <Link key={x.title} href={x.href} className="card lift p-4! grid gap-1 content-start">
        <span className="grid place-items-center size-10 rounded-xl bg-blue-50 text-blue-600"><Icon name={x.icon} size={20} /></span>
        <span className="text-slate-500 text-sm">{x.title}</span><span className="text-2xl font-bold tabular-nums">{x.value}</span><span className="text-xs text-slate-500">{x.note}</span></Link>)}
    </div>

    <div className="grid gap-4 xl:grid-cols-[1fr_340px] items-start">
      <div className="grid gap-4 min-w-0">
        {can("payments") && <Chart title="Revenue" name="Revenue" data={money} money kind="area" ranges={[7, 30]} />}
        <div className="grid gap-4 md:grid-cols-2">
          {can("appointments") && <><Chart title="Next 7 days" name="Appointments" data={coming} /><Chart title="Visit status, last 30 days onwards" name="Visits" data={statuses} kind="donut" /></>}
          {can("payments") && <Chart title="Payment methods, 30 days" name="Revenue" data={methods} money kind="donut" />}
          {can("hospital_beds") && <Chart title="Occupied beds by ward" name="Occupied" data={wards} />}
        </div>
        {can("appointments") && <section className="card"><div className="flex justify-between"><h2 className="font-semibold">Today's appointments</h2><Link className="text-blue-600 text-sm" href="/dashboard/appointments">View all</Link></div>
          {todays.length ? <ul>{todays.map(v => <li key={v.id} className="flex items-center gap-3 border-t border-slate-100 py-2.5"><span className="border-l-4 border-blue-500 pl-2 w-24 tabular-nums">{v.time}</span><span className="flex-1">{v.title}</span><span className={`badge badge-${v.status}`}>{v.status}</span></li>)}</ul> : <p className="text-slate-500 py-3">Nothing booked for today.</p>}</section>}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
        {can("appointments") && <Calendar visits={visits} today={today} />}
        <section className="card"><h2 className="font-semibold mb-3">Quick links</h2>
          <div className="grid grid-cols-3 gap-2">{quick.map(m => <Link key={m} href={`/dashboard/${m}`} className="lift grid justify-items-center gap-1 rounded-xl border border-slate-100 p-3 text-center text-xs">
            <span className="text-blue-600"><Icon name={m} size={22} /></span>{label(m)}</Link>)}</div></section>
        {!!alerts.length && <section className="card border-amber-300!"><h2 className="font-semibold">Stock needs attention ({alerts.length})</h2>
          <ul>{alerts.slice(0, 6).map(x => <li key={x.id} className="py-1 text-sm"><strong>{x.name}</strong>: {x.why}</li>)}</ul><Link className="text-blue-600 text-sm" href="/dashboard/pharmacy_inventory">Open inventory</Link></section>}
        {can("patients") && <section className="card"><h2 className="font-semibold mb-2">Recent registrations</h2>
          {recent.length ? <ul>{recent.map(p => <li key={p.id} className="flex items-center gap-2 py-1.5"><span className="grid place-items-center size-8 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">{p.full_name.slice(0, 2).toUpperCase()}</span><span className="flex-1 truncate">{p.full_name}</span><span className="text-xs text-slate-500">MA-{p.patient_code}</span></li>)}</ul> : <p>No patients yet.</p>}</section>}
      </div>
    </div>
  </>);
}
