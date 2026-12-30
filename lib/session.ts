import { redirect } from "next/navigation";
import { db } from "./supabase";
export async function session() {
  const s = await db();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await s.from("profiles").select("role").eq("id", user.id).single();
  return { s, user, role: (data?.role ?? "patient") as string };
}
