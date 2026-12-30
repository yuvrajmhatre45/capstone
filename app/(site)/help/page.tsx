const faq = [
  ["How do I register?", "Choose Register, enter your name, email and password, confirm your email if asked, then add your phone number."],
  ["How do I book a visit?", "Sign in, open Appointments, choose a doctor and a time, then send the request."],
  ["Can I change or cancel a visit?", "Yes. Open Appointments and choose Change next to an upcoming visit."],
  ["Where are my reports?", "Open Records after signing in."],
  ["I forgot my password", "Use Forgot password on the sign-in page."],
];
export default function Help() {
  return (<div className="max-w-3xl mx-auto px-5 py-10 grid gap-3">
    <h1 className="text-3xl font-bold">Help</h1>
    {faq.map(([q, a]) => <details key={q} className="card"><summary className="font-semibold">{q}</summary><p className="mt-2">{a}</p></details>)}
  </div>);
}
