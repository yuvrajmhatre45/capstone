import { redirect } from "next/navigation";
import { validName } from "@/lib/validate";
import { db } from "@/lib/supabase";
async function signUp(form: FormData) {
  "use server";
  const s = await db();
  if (!validName(String(form.get("name"))) || String(form.get("password")).length < 8) redirect("/signup?msg=error");
  const { data, error } = await s.auth.signUp({ email: String(form.get("email")), password: String(form.get("password")), options: { data: { full_name: String(form.get("name")) } } });
  redirect(error ? "/signup?msg=error" : data.session ? "/portal" : "/signup?msg=check");
}
export default async function Signup({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  return (<form action={signUp} className="card max-w-sm w-[calc(100%-2.5rem)] mx-auto my-12 grid gap-4">
    <h1 className="text-2xl font-semibold">Patient registration</h1>
    {msg && <p>{msg === "check" ? "Check your email to confirm your account." : "Registration failed. Try another email or a longer password."}</p>}
    <label>Full name<input name="name" required className="field" /></label>
    <label>Email<input name="email" type="email" required className="field" /></label>
    <label>Password<input name="password" type="password" minLength={8} required className="field" /></label>
    <button className="btn">Register</button>
  </form>);
}
