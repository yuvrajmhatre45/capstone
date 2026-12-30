import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
async function signOut() {
  "use server";
  const s = await db();
  await s.auth.signOut();
  redirect("/login");
}
export default function SignOut() {
  return <form action={signOut}><button className="underline whitespace-nowrap">Sign out</button></form>;
}
