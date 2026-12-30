import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

async function send(form: FormData) {
  "use server";
  // the link's address comes from configuration, never from the request's Host header
  const site = process.env.APP_URL?.replace(/\/+$/, "");
  if (!site) redirect("/forgot?msg=off");
  const s = await db();
  await s.auth.resetPasswordForEmail(String(form.get("email")), { redirectTo: `${site}/auth/confirm` });
  redirect("/forgot?msg=sent"); // same answer whether or not the account exists
}
export default async function Forgot({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  return (<form action={send} className="card max-w-sm w-[calc(100%-2.5rem)] mx-auto my-12 grid gap-4">
    <h1 className="text-2xl font-semibold">Reset your password</h1>
    {msg === "sent" && <p role="status">If that email has an account, a reset link is on its way. Open it in this same browser.</p>}
    {msg === "off" && <p role="alert">Password reset is not set up. Ask the front desk for help.</p>}
    <label>Email<input name="email" type="email" required className="field" /></label>
    <button className="btn">Send reset link</button>
    <a href="/login" className="underline">Back to sign in</a>
  </form>);
}
