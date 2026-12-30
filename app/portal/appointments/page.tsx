import { showHours } from "@/lib/hours";
import { book, cancel, reschedule } from "../actions";
import { patient, when } from "../me";

const messages: Record<string, string> = { sent: "Appointment requested.", moved: "New time requested.", cancelled: "Appointment cancelled.", failed: "That appointment could not be cancelled." };

export default async function Appointments({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { s, me } = await patient();
  const { msg } = await searchParams;
  const [doctors, visits] = await Promise.all([
    s.from("doctors").select("id,full_name,specialization,availability"),
    s.from("appointments").select("id,doctor_id,starts_at,status").eq("patient_id", me.id).order("starts_at", { ascending: false }),
  ]);
  return (<>
    <h1 className="text-2xl font-semibold">Appointments</h1>
    {msg && <p role="status" className="notice">{messages[msg] ?? "That slot could not be booked. Choose another future time."}</p>}
    {doctors.data?.length ? <form action={book} className="card grid gap-3 md:grid-cols-[2fr_1fr_auto] md:items-end">
      <label>Doctor<select name="doctor" required className="field">{doctors.data.map(d => <option key={d.id} value={d.id}>{d.full_name}, {d.specialization}{d.availability?.length ? ` (${showHours(d.availability)})` : ""}</option>)}</select></label>
      <label>Date and time<input type="datetime-local" name="at" required className="field" /></label><button className="btn btn-accent">Request appointment</button>
    </form> : <p className="card">No doctors are listed yet. Please contact the front desk.</p>}
    <section className="card"><h2 className="font-semibold">Your visits</h2>
      {visits.error ? <p role="alert">Could not load your visits.</p> : visits.data?.length ? visits.data.map(r => <div key={r.id} className="border-t py-3">
        <strong>{when(r.starts_at)}</strong> with {doctors.data?.find(d => d.id === r.doctor_id)?.full_name ?? "a doctor"}: {r.status}
        {["requested","confirmed"].includes(r.status) && new Date(r.starts_at) > new Date() && <details><summary className="underline">Change</summary>
          <form action={reschedule.bind(null, r.id)} className="grid gap-2 py-2 max-w-sm"><input type="datetime-local" name="at" aria-label="New date and time" required className="field" /><button className="btn">Reschedule</button></form>
          <form action={cancel.bind(null, r.id)}><button className="underline text-red-700">Cancel appointment</button></form></details>}
      </div>) : <p>None yet.</p>}
    </section>
  </>);
}
