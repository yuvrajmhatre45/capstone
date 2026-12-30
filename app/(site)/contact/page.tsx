import { contact, hospital } from "@/lib/money";
export default function Contact() {
  const c = contact();
  return (<div className="max-w-3xl mx-auto px-5 py-10 grid gap-4">
    <h1 className="text-3xl font-bold">Contact {hospital()}</h1>
    <div className="card grid gap-2">
      {c.phone && <p>Phone: <a className="underline" href={`tel:${c.phone}`}>{c.phone}</a></p>}
      {c.email && <p>Email: <a className="underline" href={`mailto:${c.email}`}>{c.email}</a></p>}
      {c.address && <p>Address: {c.address}</p>}
      {!c.phone && !c.email && !c.address && <p>Contact details have not been added yet. Please ask at the front desk.</p>}
    </div>
    <p className="notice">Emergency? Call 112.</p>
  </div>);
}
