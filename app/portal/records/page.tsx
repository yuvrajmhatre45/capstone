import { patient, when } from "../me";

export default async function Records() {
  const { s, me } = await patient();
  const [prescriptions, records, reports] = await Promise.all([
    s.from("prescriptions").select("id,created_at,content").eq("patient_id", me.id).order("created_at", { ascending: false }),
    s.from("medical_records").select("id,created_at,notes,file_path").eq("patient_id", me.id).order("created_at", { ascending: false }),
    s.from("laboratory_reports").select("id,file_path").eq("patient_id", me.id),
  ]);
  const sign = async (path: string) => (await s.storage.from("documents").createSignedUrl(path, 600)).data?.signedUrl;
  const attached = [
    ...(records.data ?? []).filter(r => r.file_path).map((r, n) => ({ id: r.id, path: r.file_path as string, title: `Medical record ${n + 1}` })),
    ...(reports.data ?? []).map((r, n) => ({ id: r.id, path: r.file_path as string, title: `Lab report ${n + 1}` })),
  ];
  const files = await Promise.all(attached.map(async f => ({ ...f, url: await sign(f.path) })));
  const sections = [["Prescriptions", prescriptions, "content"], ["Medical records", records, "notes"]] as const;
  return (<>
    <h1 className="text-2xl font-semibold">Records</h1>
    <section className="card"><h2 className="font-semibold">Reports and files</h2>
      {reports.error ? <p role="alert">Could not load your files.</p> : files.length ? files.map(f => <p key={f.id} className="border-t py-2"><a className="underline" href={f.url} target="_blank">{f.title}</a></p>) : <p>None yet.</p>}
    </section>
    {sections.map(([title, result, column]) => <section key={title} className="card"><h2 className="font-semibold">{title}</h2>
      {result.error ? <p role="alert">Could not load this section.</p> : result.data?.length ? result.data.map((r: any) => <div key={r.id} className="border-t py-2"><span className="text-slate-600">{when(r.created_at)}</span><p>{r[column]}</p></div>) : <p>None yet.</p>}
    </section>)}
  </>);
}
