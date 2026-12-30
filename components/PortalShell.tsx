import { redirect } from "next/navigation";
import Link from "next/link";
import Menu from "@/components/Menu";
import NavLink from "@/components/NavLink";
import Icon from "@/components/Icon";
import { session } from "@/lib/session";
import { hospital } from "@/lib/money";
import SignOut from "@/app/SignOut";

export default async function PortalShell({ children }: { children: React.ReactNode }) {
  const { role } = await session();
  if (role !== "patient") redirect("/dashboard");
  return (<div className="min-h-screen">
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center gap-3 p-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg"><span className="grid place-items-center size-9 rounded-xl bg-blue-600 text-white"><Icon name="brand" size={20} /></span>{hospital()}</Link>
        <Menu className="md:w-auto md:flex-row md:items-center md:ml-auto">
          <NavLink href="/portal"><Icon name="dashboard" />Overview</NavLink><NavLink href="/portal/appointments"><Icon name="appointments" />Appointments</NavLink>
          <NavLink href="/portal/records"><Icon name="records" />Records</NavLink><NavLink href="/portal/bills"><Icon name="invoices" />Bills</NavLink>
          <NavLink href="/assistant"><Icon name="assistant" />Assistant</NavLink>
          <span className="px-3 py-1"><SignOut /></span>
        </Menu>
      </div>
    </header>
    <main className="max-w-5xl mx-auto p-5 grid grid-cols-1 gap-5">{children}</main>
  </div>);
}
