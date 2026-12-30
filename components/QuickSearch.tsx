"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

// Ctrl/Cmd+K jumps to any page the role can open, or searches patients by what was typed.
export default function QuickSearch({ pages, patients }: { pages: { href: string; title: string }[]; patients: boolean }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current?.focus(); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const term = q.trim();
  const items = [...pages.filter(p => p.title.toLowerCase().includes(term.toLowerCase())),
    ...(patients && term ? [{ href: `/dashboard/patients?q=${encodeURIComponent(term)}`, title: `Find patient "${term}"` }] : [])].slice(0, 7);
  const go = (href: string) => { setOpen(false); setQ(""); input.current?.blur(); router.push(href); };
  return (<div className="relative flex-1 max-w-md">
    <Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <input ref={input} value={q} placeholder="Search pages or patients (Ctrl+K)" aria-label="Quick search" role="combobox" aria-expanded={open} aria-controls="quick-results"
      className="field mt-0! pl-9!" onChange={e => { setQ(e.target.value); setOpen(true); setAt(0); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
      onKeyDown={e => {
        if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, items.length - 1)); }
        if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
        if (e.key === "Enter" && items[at]) go(items[at].href);
        if (e.key === "Escape") setOpen(false);
      }} />
    {open && !!items.length && <ul id="quick-results" role="listbox" className="absolute z-20 mt-1 w-full card p-1!">
      {items.map((p, i) => <li key={p.href} role="option" aria-selected={i === at}><button type="button" onMouseDown={e => e.preventDefault()} onClick={() => go(p.href)} className={`w-full text-left rounded-lg px-3 py-2 ${i === at ? "bg-blue-50" : ""}`}>{p.title}</button></li>)}
    </ul>}
  </div>);
}
