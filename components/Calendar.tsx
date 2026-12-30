"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
export type Visit = { id: string; day: string; time: string; title: string; status: string };

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
export default function Calendar({ visits, today }: { visits: Visit[]; today: string }) {
  const [y0, m0] = today.split("-").map(Number);
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState(today);
  const first = new Date(Date.UTC(y0, m0 - 1 + offset, 1)), year = first.getUTCFullYear(), month = first.getUTCMonth();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const list = visits.filter(v => v.day === day);
  return (<section className="card grid gap-3 content-start">
    <div className="flex items-center justify-between"><h2 className="font-semibold">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
      {/* appointments are loaded for two months either side of today */}
      <span className="flex gap-1">{([[-1, ChevronLeft, "Previous month"], [1, ChevronRight, "Next month"]] as const).map(([step, I, text]) =>
        <button key={text} type="button" aria-label={text} disabled={Math.abs(offset + step) > 2} onClick={() => setOffset(offset + step)} className="rounded-lg p-1 hover:bg-blue-50 disabled:opacity-30"><I size={18} /></button>)}</span></div>
    <div className="grid grid-cols-7 text-center text-sm gap-y-1">
      {["S","M","T","W","T","F","S"].map((d, i) => <span key={i} className="text-slate-400 text-xs">{d}</span>)}
      {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={`x${i}`} />)}
      {Array.from({ length: count }, (_, i) => { const date = iso(year, month, i + 1), has = visits.some(v => v.day === date);
        return <button key={date} type="button" aria-pressed={date === day} aria-label={`${date}${has ? ", has appointments" : ""}`} onClick={() => setDay(date)}
          className={`mx-auto size-8 rounded-full relative ${date === day ? "bg-blue-600 text-white font-semibold" : date === today ? "bg-blue-100" : "hover:bg-blue-50"}`}>{i + 1}
          {has && <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 size-1 rounded-full ${date === day ? "bg-white" : "bg-blue-600"}`} />}</button>; })}
    </div>
    <div className="border-t pt-2" aria-live="polite"><p className="text-sm text-slate-500">{day === today ? "Today" : day}</p>
      {list.length ? <ul>{list.map(v => <li key={v.id} className="flex items-center gap-2 py-1.5"><span className="text-sm tabular-nums w-20 shrink-0">{v.time}</span><span className="flex-1 truncate">{v.title}</span><span className={`badge badge-${v.status}`}>{v.status}</span></li>)}</ul> : <p className="text-sm py-1">No appointments.</p>}
    </div>
  </section>);
}
