// Everything the assistant can see. Queries run with the user's own session, so RLS applies.
// Deliberately no names, phone numbers, history, prescriptions, records or reports.
import type { SupabaseClient } from "@supabase/supabase-js";
import { showHours } from "./hours";

const when = (v: string) => new Date(v).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export async function facts(s: SupabaseClient, role: string) {
  const out: Record<string, unknown> = { role, now: when(new Date().toISOString()) };
  const must = <T,>(r: { data: T | null; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data as T; };
  const own = role === "patient" ? must(await s.rpc("my_patient")) : null;

  if (["patient","doctor","receptionist","admin","super_admin"].includes(role)) {
    const doctors = must(await s.from("doctors").select("id,full_name,specialization,availability")) ?? [];
    let q = s.from("appointments").select("patient_id,doctor_id,starts_at,status").gte("starts_at", new Date(Date.now() - 864e5).toISOString()).neq("status", "cancelled").order("starts_at").limit(50);
    if (own) q = q.eq("patient_id", own);
    const appts = must(await q) ?? [];
    const codes = own ? [] : must(await s.from("patients").select("id,patient_code").in("id", appts.map(a => a.patient_id))) ?? [];
    out.doctors = doctors.map(d => ({ name: d.full_name, specialization: d.specialization, hours: showHours(d.availability) || "not set" }));
    out.appointments_from_yesterday_max_50 = appts.map(a => ({ when: when(a.starts_at), status: a.status, doctor: doctors.find(d => d.id === a.doctor_id)?.full_name, patient: codes.find(p => p.id === a.patient_id)?.patient_code ? `MA-${codes.find(p => p.id === a.patient_id)!.patient_code}` : undefined }));
  }
  if (["patient","billing","admin","super_admin"].includes(role)) {
    let q = s.from("invoices").select("id,total,created_at").eq("status", "unpaid").order("created_at", { ascending: false }).limit(50);
    if (own) q = q.eq("patient_id", own);
    const bills = must(await q) ?? [];
    const paid = bills.length ? must(await s.from("payments").select("invoice_id,amount").in("invoice_id", bills.map(b => b.id))) ?? [] : [];
    out.unpaid_bills_max_50 = bills.map(b => ({ invoice: b.id.slice(0, 8).toUpperCase(), date: when(b.created_at), total: Number(b.total), balance: Number(b.total) - paid.filter(p => p.invoice_id === b.id).reduce((a, p) => a + Number(p.amount), 0) }));
  }
  if (["receptionist","admin","super_admin"].includes(role)) {
    const beds = must(await s.from("hospital_beds").select("ward,bed_no").eq("occupied", false).limit(100)) ?? [];
    out.free_beds_max_100 = beds.map(b => `${b.ward}-${b.bed_no}`);
  }
  if (["admin","super_admin"].includes(role)) {
    const [stock, meds] = [must(await s.from("pharmacy_inventory").select("medicine_id,quantity,reorder_level,expiry").limit(500)) ?? [], must(await s.from("medicines").select("id,name").limit(500)) ?? []];
    const soon = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    out.stock_low_or_expiring_within_30_days = stock.filter(x => x.quantity <= x.reorder_level || x.expiry <= soon).map(x => ({ medicine: meds.find(m => m.id === x.medicine_id)?.name, quantity: x.quantity, reorder_level: x.reorder_level, expiry: x.expiry }));
  }
  return out;
}
