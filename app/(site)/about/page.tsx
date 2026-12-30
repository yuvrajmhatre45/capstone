import { hospital } from "@/lib/money";
export default function About() {
  return (<div className="max-w-3xl mx-auto px-5 py-10 grid gap-4">
    <h1 className="text-3xl font-bold">About {hospital()}</h1>
    <p>This website lets patients and hospital staff work from the same up-to-date information: appointments, admissions, records, pharmacy stock and billing.</p>
    <div className="card grid gap-2"><h2 className="font-semibold">Your privacy</h2>
      <p>Each person sees only what their role needs. Your medical records are visible to you and to the doctors treating you.</p></div>
  </div>);
}
