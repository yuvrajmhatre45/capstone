import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

async function change(form: FormData) {
  "use server";
  const jar = await cookies();
  if (!jar.get("recovery")) redirect("/login?error=link");
  const password = String(form.get("password"));
  if (password.length < 8 || password !== String(form.get("again"))) redirect("/reset?msg=match");
  const s = await db();
  const { error } = await s.auth.updateUser({ password });
  if (error) redirect("/reset?msg=failed");
  await s.auth.signOut(); // ends every session for this account
  jar.set("recovery", "", { maxAge: 0, path: "/reset" });
  redirect("/login?reset=1");
}
export default async function Reset({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  if (!(await cookies()).get("recovery")) redirect("/login?error=link");
  const { msg } = await searchParams;
  return (<form action={change} className="card max-w-sm w-[calc(100%-2.5rem)] mx-auto my-12 grid gap-4">
    <h1 className="text-2xl font-semibold">Choose a new password</h1>
    {msg && <p role="alert">{msg === "match" ? "Both entries must match and be at least 8 characters." : "Could not change it. Try a different password or ask for a new link."}</p>}
    <label>New password<input name="password" type="password" minLength={8} required autoComplete="new-password" className="field" /></label>
    <label>Repeat it<input name="again" type="password" minLength={8} required autoComplete="new-password" className="field" /></label>
    <button className="btn">Save password</button>
  </form>);
}
