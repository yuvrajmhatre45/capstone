// Landing point of the reset email: either ?code= (default template) or ?token_hash=&type=recovery.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const code = q.get("code"), token_hash = q.get("token_hash");
  const s = await db();
  const failed = code ? (await s.auth.exchangeCodeForSession(code)).error
    : token_hash && q.get("type") === "recovery" ? (await s.auth.verifyOtp({ type: "recovery", token_hash })).error
    : true;
  if (failed) redirect("/login?error=link");
  // lets /reset tell a fresh email link from a session someone left signed in
  (await cookies()).set("recovery", "1", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/reset" });
  redirect("/reset");
}
