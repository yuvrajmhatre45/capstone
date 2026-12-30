import { redirect } from "next/navigation";
import { session } from "@/lib/session";

// The signed-in patient's own record. RLS enforces this too; the filter keeps queries clear.
export async function patient() {
  const { s, user, role } = await session();
  if (role !== "patient") redirect("/dashboard");
  const { data } = await s.from("patients").select("id,full_name,patient_code").eq("user_id", user.id).maybeSingle();
  if (!data) redirect("/portal");
  return { s, me: data };
}
export const when = (v: string) => new Date(v).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
