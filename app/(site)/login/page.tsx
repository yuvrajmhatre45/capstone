import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

async function signIn(form: FormData) {
  "use server";
  const s = await db();
  const { error } = await s.auth.signInWithPassword({ email: String(form.get("email")), password: String(form.get("password")) });
  redirect(error ? `/login?error=${error.code === "email_not_confirmed" ? "confirm" : "1"}` : "/dashboard");
}
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; reset?: string }> }) {
  const { error, reset } = await searchParams;
  return (
    <div className="grid place-items-center px-5 py-12">
      <form action={signIn} className="card w-full max-w-sm grid gap-4">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        {error && <p role="alert" className="text-red-700">{error === "confirm" ? "Confirm your email first, using the link we sent you." : error === "link" ? "That reset link is invalid or has expired. Ask for a new one." : "Email or password is incorrect."}</p>}
        {reset && <p role="status">Password changed. Sign in with the new one.</p>}
        <label>Email<input name="email" type="email" required className="field" /></label>
        <label>Password<input name="password" type="password" required className="field" /></label>
        <button className="btn">Sign in</button>
        <a href="/forgot" className="underline">Forgot password?</a>
        <a href="/signup" className="underline">New patient? Register</a>
      </form>
    </div>
  );
}
