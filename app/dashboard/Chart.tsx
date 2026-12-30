"use client";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
type Point = { label: string; value: number };
const colours = ["#2563eb", "#14b8a6", "#f59e0b", "#ef4444", "#8b5cf6"];
const show = (money?: boolean) => (v: unknown) => money ? `₹${Number(v).toLocaleString("en-IN")}` : String(v);

export default function Chart({ title, data, name, money, kind = "bar", ranges }: { title: string; data: Point[]; name: string; money?: boolean; kind?: "bar" | "area" | "donut"; ranges?: number[] }) {
  const [range, setRange] = useState(ranges?.[0]);
  const rows = range ? data.slice(-range) : data;
  const total = rows.reduce((a, p) => a + p.value, 0);
  // an array, not a fragment: the chart only finds its axes among direct children
  const axes = [<CartesianGrid key="g" stroke="#eef2f7" vertical={false} />, <XAxis key="x" dataKey="label" tickLine={false} axisLine={false} fontSize={12} />,
    <YAxis key="y" allowDecimals={!!money} width={48} tickLine={false} axisLine={false} fontSize={12} />, <Tooltip key="t" formatter={show(money)} />];
  return (<section className="card min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-2 mb-3"><h2 className="font-semibold">{title}</h2>
      {ranges && <span className="flex gap-1 text-sm rounded-xl bg-slate-100 p-1">{ranges.map(r => <button key={r} type="button" className="seg" aria-pressed={r === range} onClick={() => setRange(r)}>{r} days</button>)}</span>}</div>
    {!total ? <p className="text-slate-500 py-8 text-center">No data yet.</p> : <ResponsiveContainer width="100%" height={220}>
      {kind === "area" ? <AreaChart data={rows}>{axes}<Area type="monotone" dataKey="value" name={name} stroke="#2563eb" strokeWidth={2} fill="#2563eb" fillOpacity={.12} /></AreaChart>
        : kind === "donut" ? <PieChart><Pie data={rows} dataKey="value" nameKey="label" innerRadius={55} outerRadius={85} paddingAngle={2}>{rows.map((r, i) => <Cell key={r.label} fill={colours[i % colours.length]} />)}</Pie><Tooltip formatter={show(money)} /></PieChart>
        : <BarChart data={rows}>{axes}<Bar dataKey="value" name={name} fill="#2563eb" radius={[6, 6, 0, 0]} /></BarChart>}
    </ResponsiveContainer>}
    {kind === "donut" && !!total && <ul className="flex flex-wrap justify-center gap-3 text-sm">{rows.map((r, i) => <li key={r.label} className="flex items-center gap-1"><span className="size-2.5 rounded-full" style={{ background: colours[i % colours.length] }} />{r.label}: {show(money)(r.value)}</li>)}</ul>}
  </section>);
}
