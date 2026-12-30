import { refund } from "./refund";
import { all } from "@/lib/all";
import { rupees } from "@/lib/money";
import Icon from "@/components/Icon";
import Submit from "@/components/Submit";
import LiveFilter from "@/components/LiveFilter";
import { notFound, redirect } from "next/navigation";
import { session } from "@/lib/session";
import { parseHours, showHours } from "@/lib/hours";
import { access, label, modules } from "@/lib/modules";

async function guard(m: string) {
  const c = await session();
  if (!modules[m] || !access[c.role]?.includes(m)) notFound();
  return c;
}
const done = (m: string, error?: { message: string } | null) => redirect(`/dashboard/${m}${error ? `?error=${encodeURIComponent(error.message)}` : ""}`);

const editable = (role: string, m: string) => role !== "doctor" || ["prescriptions","medical_records","laboratory_tests"].includes(m);
const explain = (e: { code?: string; message: string } | null) => !e ? null
  : e.code === "23503" ? { message: "Other records depend on this one, so it cannot be deleted." }
  : e.code === "23505" ? { message: "That entry already exists, or the slot or bed is taken." } : e;

function invalid(m: string, form: FormData) {
  for (const f of modules[m]) {
    const v = String(form.get(f.name) ?? "").trim();
    if (!v) { if (!f.optional && form.has(f.name)) return `${label(f.name)} is required.`; continue; }
    if (f.name === "availability" && !parseHours(v)) return "Write hours like: Mon 09:00-13:00; Tue 14:00-17:00";
    if (v.length > 2000) return `${label(f.name)} is too long.`;
    if (f.type === "number" && !(Number.isFinite(Number(v)) && Number(v) >= 0)) return `${label(f.name)} must be 0 or more.`;
    if (f.name === "amount" && Number(v) <= 0) return "Amount must be more than 0.";
    if (["quantity","reorder_level"].includes(f.name) && !Number.isInteger(Number(v))) return `${label(f.name)} must be a whole number.`;
    if (f.type === "tel" && !/^\+?[0-9 -]{7,15}$/.test(v)) return "Enter a valid phone number.";
    if (f.name === "dob" && v > new Date().toISOString().slice(0, 10)) return "Date of birth cannot be in the future.";
  }
  return null;
}

async function save(m: string, id: string | null, form: FormData) {
  "use server";
  const { s, role } = await guard(m);
  if (id && !editable(role, m)) notFound();
  const bad = invalid(m, form);
  if (bad) done(m, { message: bad });
  const row: Record<string, unknown> = {};
  for (const f of modules[m]) {
    if (!form.has(f.name)) continue;
    const v = String(form.get(f.name)).trim();
    if (!v) { if (id && f.optional) row[f.name] = f.name === "availability" ? [] : null; continue; }
    row[f.name] = f.name === "availability" ? parseHours(v) : f.name === "items" ? [{ description: v }] : f.type === "datetime-local" ? `${v}:00+05:30` : v;
  }
  if (m === "appointments" && !id) row.status = "confirmed";
  if (!id) done(m, explain((await s.from(m).insert(row)).error));
  const r = await s.from(m).update(row).eq("id", id!).select("id");
  done(m, explain(r.error) ?? (r.data?.length ? null : { message: "Not saved: not found or not permitted." }));
}
async function remove(m: string, id: string) {
  "use server";
  const { s, role } = await guard(m);
  if (!editable(role, m)) notFound();
  const r = await s.from(m).delete().eq("id", id).select("id");
  done(m, explain(r.error) ?? (r.data?.length ? null : { message: "Not deleted: not found or not permitted." }));
}
async function change(m: string, id: string, patch: Record<string, string>) {
  "use server";
  const { s } = await guard(m);
  const allowed = m === "appointments" ? { status: ["confirmed","completed","cancelled"].includes(patch.status) ? patch.status : "confirmed" }
    : m === "admissions" ? { discharged_at: new Date().toISOString() } : null;
  if (!allowed) notFound();
  done(m, (await s.from(m).update(allowed).eq("id", id)).error);
}

export default async function Module({ params, searchParams }: { params: Promise<{ module: string }>; searchParams: Promise<{ notice?: string; error?: string; q?: string; edit?: string; sort?: string; dir?: string }> }) {
  const { module: m } = await params;
  const { s, role } = await guard(m);
  const fields = modules[m].filter(f => !(role === "doctor" && f.name === "doctor_id"));
  const names: Record<string, Map<string, string>> = {};
  for (const f of modules[m]) if (f.ref) {
    const [table, column] = f.ref;
    const { data } = await all((a, b) => s.from(table).select(`id,${column}`).order(column).order("id").range(a, b));
    names[f.name] = new Map((data as any[] ?? []).map(r => [r.id, String(r[f.ref![1]])]));
  }
  const mine = role === "doctor" ? (await s.rpc("my_doctor")).data : null;
  // newest first, so what falls past the server's row cap is the oldest
  const newest = ({ patients: "created_at", prescriptions: "created_at", medical_records: "created_at", invoices: "created_at", appointments: "starts_at", payments: "paid_at", admissions: "admitted_at" } as Record<string, string>)[m];
  let query = s.from(m).select("*", { count: "exact" });
  if (newest) query = query.order(newest, { ascending: false });
  const { data: rows, error: loadError, count } = await query.order("id").limit(1000);
  const { notice, error, q = "", edit, sort, dir } = await searchParams;
  const soon = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const canAdd = !(role === "doctor" && ["patients","appointments"].includes(m));
  const show = (r: any, f: (typeof fields)[number]): string => String((f.name === "availability" ? showHours(r[f.name]) : f.ref ? names[f.name].get(r[f.name]) : f.name === "items" ? r.items?.[0]?.description : f.type === "datetime-local" ? new Date(r[f.name]).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : r[f.name]) ?? "");
  const code = (r: any) => String(r.status ?? (r.patient_code ? `MA-${r.patient_code}` : ""));
  const term = q.trim().toLowerCase();
  const list = (rows ?? []).filter((r: any) => !term || [...modules[m].map(f => show(r, f)), code(r)].join(" ").toLowerCase().includes(term));
  // click a column heading to sort; click again to reverse
  const column = modules[m].find(f => f.name === sort);
  if (column) list.sort((a: any, b: any) => (dir === "desc" ? -1 : 1) * (column.type === "datetime-local" ? String(a[column.name]).localeCompare(String(b[column.name])) : show(a, column).localeCompare(show(b, column), "en", { numeric: true })));
  // a record being edited may be older than the loaded page
  const current: any = editable(role, m) && edit ? rows?.find((r: any) => r.id === edit) ?? (await s.from(m).select("*").eq("id", edit).maybeSingle()).data ?? undefined : undefined;
  const value = (f: (typeof fields)[number]) => { const v = current?.[f.name]; return v == null ? "" : f.name === "availability" ? showHours(v) : f.name === "items" ? v[0]?.description ?? "" : f.type === "datetime-local" ? new Date(v).toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).slice(0, 16).replace(" ", "T") : String(v); };
  return (<>
    <div className="flex items-center gap-3"><span className="grid place-items-center size-11 rounded-xl bg-blue-600 text-white"><Icon name={m} size={22} /></span>
      <div><h1 className="text-2xl font-semibold">{label(m)}</h1><p className="text-sm text-slate-500">{count ?? list.length} {(count ?? list.length) === 1 ? "record" : "records"}</p></div></div>
    {notice && <p role="status">{notice}</p>}
    {(error || loadError) && <p role="alert" className="text-red-700">{error ?? loadError?.message}</p>}
    <form className="flex gap-2"><LiveFilter initial={q} /><button className="btn">Search</button></form>
    {(canAdd || current) && <details open className="bg-white p-4"><summary className="font-semibold">{current ? "Edit entry" : "Add new"}</summary>
    <form key={current?.id ?? "new"} action={save.bind(null, m, current?.id ?? null)} className="mt-3 grid gap-3 sm:grid-cols-3 items-end">
      {mine && <input type="hidden" name="doctor_id" value={mine} />}
      {fields.map(f => <label key={f.name}>{label(f.name)}
        {f.ref || f.options ? <select name={f.name} required={!f.optional} defaultValue={value(f)} className="field"><option value="">Choose</option>
          {(f.options ? f.options.map(o => [o, o]) : [...names[f.name]]).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          : <input name={f.name} type={f.type} step={f.type === "number" ? "0.01" : undefined} min={f.type === "number" ? 0 : undefined} required={!f.optional} defaultValue={value(f)} className="field" />}
      </label>)}
      <Submit>{current ? "Save changes" : "Save"}</Submit>
      {current && <a href={`/dashboard/${m}`} className="underline">Cancel edit</a>}
    </form></details>}
    {(count ?? 0) > (rows?.length ?? 0) && <p role="status">Showing {rows?.length} of {count} records{newest ? ", newest first" : ""}. Search covers only these.</p>}
    <div className="overflow-x-auto bg-white"><table data-filter className="w-full text-left">
      <thead><tr>{modules[m].map(f => <th key={f.name} className="p-3" aria-sort={sort === f.name ? (dir === "desc" ? "descending" : "ascending") : undefined}>
        <a href={`?${new URLSearchParams({ ...(q && { q }), sort: f.name, dir: sort === f.name && dir !== "desc" ? "desc" : "asc" })}`}>{label(f.name)}{sort === f.name ? (dir === "desc" ? " ▼" : " ▲") : ""}</a></th>)}<th className="p-2">Status</th></tr></thead>
      <tbody>{list.map((r: any) => <tr key={r.id} className={`border-t ${m === "pharmacy_inventory" && (r.quantity <= r.reorder_level || r.expiry <= soon) ? "bg-amber-100" : ""}`}>
        {modules[m].map(f => <td key={f.name} className="p-3">{show(r, f)}</td>)}
        <td className="p-3 whitespace-nowrap">{code(r) && <span className={`badge badge-${code(r)}`}>{code(r)}</span>}
          {m === "invoices" && <a className="underline ml-2" href={`/invoice/${r.id}`}>Print</a>}
          {m === "payments" && <a className="underline ml-2" href={`/receipt/${r.id}`}>Receipt</a>}
          {m === "payments" && r.gateway_ref ? <span className="ml-2">{r.refund_of ? "Refund" : "Online"}</span> : null}
          {m === "payments" && ["admin","super_admin"].includes(role) && r.gateway_ref && !r.refund_of && !list.some((x: any) => x.refund_of === r.id && -x.amount >= r.amount) &&
            <details className="inline-block ml-2"><summary>Refund</summary><form action={refund.bind(null, r.id)}><button className="underline text-red-700">Refund {rupees(r.amount)} to the patient</button></form></details>}
          {editable(role, m) && !r.gateway_ref && <><a className="underline ml-2" href={`/dashboard/${m}?edit=${r.id}`}>Edit</a>
            <details className="inline-block ml-2"><summary>Delete</summary><form action={remove.bind(null, m, r.id)}><button className="underline text-red-700">Confirm delete</button></form></details></>}
          {m === "appointments" && role !== "doctor" && ["confirmed","completed","cancelled"].map(x => <form key={x} action={change.bind(null, m, r.id, { status: x })} className="inline"><button className="underline ml-2">{label(x)}</button></form>)}
          {m === "admissions" && !r.discharged_at && <form action={change.bind(null, m, r.id, {})}><button className="underline">Discharge</button></form>}
        </td></tr>)}</tbody>
    </table>{!list.length && <p className="p-3">{term ? "No matches." : "Nothing here yet."}</p>}</div>
  </>);
}
