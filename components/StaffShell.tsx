import { redirect } from "next/navigation";
import Link from "next/link";
import Menu from "@/components/Menu";
import NavLink from "@/components/NavLink";
import Icon from "@/components/Icon";
import QuickSearch from "@/components/QuickSearch";
import { session } from "@/lib/session";
import { access, label } from "@/lib/modules";
import { hospital } from "@/lib/money";
import SignOut from "@/app/SignOut";

const groups: [string, string[]][] = [
  ["Patient care", ["patients","appointments","admissions","prescriptions","medical_records","laboratory_tests","reports"]],
  ["Billing", ["invoices","payments","receipts"]],
  ["Hospital", ["departments","doctors","hospital_beds","medicines","pharmacy_inventory"]],
];
export default async function StaffShell({ children }: { children: React.ReactNode }) {
  const { s, user, role } = await session();
  if (role === "patient") redirect("/portal");
  const links = access[role] ?? [];
  const { data: me } = await s.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const name = me?.full_name || user.email || "";
  const pages = [{ href: "/dashboard", title: "Dashboard" }, ...links.map(m => ({ href: `/dashboard/${m}`, title: label(m) })),
    ...(role === "super_admin" ? [{ href: "/dashboard/staff", title: "Staff and roles" }] : []), { href: "/assistant", title: "Assistant" }];
  const add = ["patients","appointments","invoices","prescriptions"].filter(m => links.includes(m) && !(role === "doctor" && ["patients","appointments"].includes(m)));
  return (<div className="staff min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
    <aside className="bg-white border-r border-slate-200 p-4 flex flex-wrap lg:flex-col lg:flex-nowrap items-center lg:items-stretch gap-3 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
      <Link href="/" className="flex items-center gap-2 font-bold text-lg"><span className="grid place-items-center size-9 rounded-xl bg-blue-600 text-white"><Icon name="brand" size={20} /></span>{hospital()}</Link>
      <Menu at="lg">
        <NavLink href="/dashboard"><Icon name="dashboard" />Dashboard</NavLink>
        {groups.map(([title, items]) => items.some(m => links.includes(m)) && <div key={title} className="grid gap-1">
          <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</p>
          {items.filter(m => links.includes(m)).map(m => <NavLink key={m} href={`/dashboard/${m}`}><Icon name={m} />{label(m)}</NavLink>)}
        </div>)}
        <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Tools</p>
        {role === "super_admin" && <NavLink href="/dashboard/staff"><Icon name="staff" />Staff and roles</NavLink>}
        <NavLink href="/assistant"><Icon name="assistant" />Assistant</NavLink>
        <NavLink href="/"><Icon name="website" />Website</NavLink>
      </Menu>
    </aside>
    <div className="min-w-0 grid grid-rows-[auto_1fr]">
      <header className="flex flex-wrap items-center gap-3 bg-white border-b border-slate-200 px-5 py-3">
        <QuickSearch pages={pages} patients={links.includes("patients")} />
        <div className="ml-auto flex items-center gap-3">
          {!!add.length && <details className="relative"><summary className="btn list-none py-1.5!" aria-label="Add new">+ New</summary>
            <div className="absolute right-0 z-20 mt-1 card p-1! w-44">{add.map(m => <Link key={m} href={`/dashboard/${m}`} className="navlink"><Icon name={m} />{label(m)}</Link>)}</div></details>}
          <span className="grid place-items-center size-9 rounded-full bg-blue-100 text-blue-700 font-bold text-sm" aria-hidden>{name.slice(0, 2).toUpperCase()}</span>
          <span className="hidden sm:grid leading-tight"><span className="font-semibold truncate max-w-40">{name}</span><span className="text-xs text-slate-500">{label(role)}</span></span>
          <SignOut />
        </div>
      </header>
      <main className="p-4 md:p-6 grid grid-cols-1 gap-5 content-start min-w-0">{children}</main>
    </div>
  </div>);
}
