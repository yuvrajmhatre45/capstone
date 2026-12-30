"use server";
import { redirect } from "next/navigation";
import { isFuture, validName, validPhone } from "@/lib/validate";
import { session } from "@/lib/session";

export async function register(form: FormData) {
  "use server";
  const { s, user } = await session();
  const name = String(form.get("name")).trim(), phone = String(form.get("phone")).trim();
  if (!validName(name) || !validPhone(phone)) redirect("/portal?msg=invalid");
  const { error } = await s.from("patients").insert({ user_id: user.id, full_name: name, phone });
  redirect(error ? "/portal?msg=invalid" : "/portal");
}
export async function book(form: FormData) {
  "use server";
  const { s } = await session();
  if (!isFuture(String(form.get("at")))) redirect("/portal/appointments?msg=taken");
  const { data: id } = await s.rpc("my_patient");
  const { error } = await s.from("appointments").insert({ patient_id: id, doctor_id: String(form.get("doctor")), starts_at: `${form.get("at")}:00+05:30` });
  redirect(`/portal/appointments?msg=${error ? "taken" : "sent"}`);
}
export async function cancel(id: string) {
  "use server";
  const { s } = await session();
  const { error } = await s.rpc("cancel_appointment", { a: id });
  redirect(`/portal/appointments?msg=${error ? "failed" : "cancelled"}`);
}
export async function reschedule(id: string, form: FormData) {
  "use server";
  const { s } = await session();
  const { error } = await s.rpc("reschedule_appointment", { a: id, t: `${form.get("at")}:00+05:30` });
  redirect(`/portal/appointments?msg=${error ? "taken" : "moved"}`);
}
