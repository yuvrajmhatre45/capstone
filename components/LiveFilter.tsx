"use client";
// Hides table rows as you type. Pressing Enter still runs the full search on the server.
export default function LiveFilter({ initial }: { initial: string }) {
  return <input name="q" defaultValue={initial} placeholder="Type to filter" aria-label="Search" className="field mt-0!"
    onChange={e => { const term = e.target.value.trim().toLowerCase();
      document.querySelectorAll<HTMLTableRowElement>("table[data-filter] tbody tr").forEach(r => { r.hidden = !r.textContent!.toLowerCase().includes(term); }); }} />;
}
