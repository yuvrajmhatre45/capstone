import { notFound, redirect } from "next/navigation";
import { session } from "@/lib/session";
import { label } from "@/lib/modules";

const roles = ["patient","receptionist","billing","doctor","admin","super_admin"];
async function guard() {
  const c = await session();
  if (c.role !== "super_admin") notFound();
  return c;
}
const back = (msg: string) => redirect(`/dashboard/staff?msg=${encodeURIComponent(msg)}`);

async function save(id: string, form: FormData) {
  "use server";
  const { s, user } = await guard();
  const role = String(form.get("role")), name = String(form.get("full_name")).trim();
  if (!roles.includes(role)) back("Choose a role.");
  if (name.length < 2 || name.length > 100) back("Enter a name of 2 to 100 characters.");
  if (id === user.id && role !== "super_admin") back("You cannot remove your own super admin role. Ask another super admin.");
  const { data, error } = await s.from("profiles").update({ role, full_name: name }).eq("id", id).select("id");
  back(error?.message ?? (data?.length ? "Saved." : "Not saved: not found or not permitted."));
}

export default async function Staff({ searchParams }: { searchParams: Promise<{ msg?: string; q?: string }> }) {
  const { s } = await guard();
  const { msg, q = "" } = await searchParams;
  const term = q.trim().replace(/[^\p{L}\p{N} @._-]/gu, "");
  let query = s.from("profiles").select("id,full_name,email,role").order("role").limit(100);
  // without a search, list staff only: patients can be many
  query = term ? query.or(`full_name.ilike."%${term}%",email.ilike."%${term}%"`) : query.neq("role", "patient");
  const { data, error } = await query;
  return (<>
    <h1 className="text-2xl font-semibold">Staff and roles</h1>
    <p>New staff register or are added in Supabase first, then search for them here. A doctor also needs an entry on the Doctors screen linked to their account.</p>
    {(msg || error) && <p role="status">{msg ?? error?.message}</p>}
    <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search" className="field" /><button className="btn">Search</button></form>
    {!data?.length && <p>No matches.</p>}
    {data?.map(p => <form key={`${p.id}:${p.role}:${p.full_name}`} action={save.bind(null, p.id)} className="bg-white p-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] items-end">
      <span className="break-all">{p.email ?? p.id.slice(0, 8)}</span>
      <label>Name<input name="full_name" required minLength={2} maxLength={100} defaultValue={p.full_name} className="field" /></label>
      <label>Role<select name="role" defaultValue={p.role} className="field">{roles.map(r => <option key={r} value={r}>{label(r)}</option>)}</select></label>
      <button className="btn">Save</button>
    </form>)}
  </>);
}
