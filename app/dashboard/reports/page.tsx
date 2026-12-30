import { notFound, redirect } from "next/navigation";
import { session } from "@/lib/session";

async function guard() {
  const c = await session();
  if (c.role !== "doctor") notFound();
  return c;
}
const back = (msg: string) => redirect(`/dashboard/reports?msg=${encodeURIComponent(msg)}`);

async function upload(kind: "record" | "lab", form: FormData) {
  "use server";
  const { s } = await guard();
  const file = form.get("file") as File;
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" } as Record<string, string>)[file.type];
  if (!ext || !file.size || file.size > 2_800_000) back("Use a JPG, PNG or PDF under 2.8 MB.");
  const id = String(form.get("id"));
  const test = kind === "lab" ? (await s.from("laboratory_tests").select("patient_id").eq("id", id).single()).data : null;
  const patient: string | undefined = kind === "lab" ? test?.patient_id : id;
  if (!patient) back("Choose a patient or test.");
  const path = `clinical/${patient}/${crypto.randomUUID()}.${ext}`;
  const stored = await s.storage.from("documents").upload(path, file);
  if (stored.error) back(stored.error.message);
  const { error } = kind === "lab"
    ? await s.from("laboratory_reports").insert({ test_id: id, patient_id: patient, file_path: path })
    : await s.from("medical_records").insert({ patient_id: patient, doctor_id: (await s.rpc("my_doctor")).data, notes: String(form.get("notes")).slice(0, 2000), file_path: path });
  if (error) { await s.storage.from("documents").remove([path]); back(error.message); }
  back("Uploaded.");
}

export default async function Reports({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { s } = await guard();
  const { msg } = await searchParams;
  const { data: patients } = await s.from("patients").select("id,full_name,patient_code").limit(500);
  const { data: tests } = await s.from("laboratory_tests").select("id,patient_id,test_name").limit(500);
  const name = (id: string) => { const p = patients?.find(x => x.id === id); return p ? `MA-${p.patient_code} ${p.full_name}` : ""; };
  const file = <label>File<input type="file" name="file" accept="image/jpeg,image/png,application/pdf" required className="field" /></label>;
  return (<>
    <h1 className="text-2xl font-semibold">Upload reports</h1>
    {msg && <p role="status">{msg}</p>}
    <form action={upload.bind(null, "record")} className="bg-white p-4 grid gap-3"><h2 className="font-semibold">Medical record</h2>
      <label>Patient<select name="id" required className="field"><option value="">Choose</option>{patients?.map(p => <option key={p.id} value={p.id}>{name(p.id)}</option>)}</select></label>
      <label>Notes<input name="notes" maxLength={2000} className="field" /></label>{file}<button className="btn">Upload</button></form>
    <form action={upload.bind(null, "lab")} className="bg-white p-4 grid gap-3"><h2 className="font-semibold">Lab report</h2>
      <label>Test<select name="id" required className="field"><option value="">Choose</option>{tests?.map(t => <option key={t.id} value={t.id}>{t.test_name}, {name(t.patient_id)}</option>)}</select></label>
      {file}<button className="btn">Upload</button></form>
  </>);
}
