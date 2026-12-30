import Link from "next/link";
import Menu from "@/components/Menu";
import NavLink from "@/components/NavLink";
import { hospital } from "@/lib/money";

export const dynamic = "force-dynamic"; // hospital name and contacts are read at run time
const pages = [["/", "Home"], ["/about", "About"], ["/services", "Services"], ["/help", "Help"], ["/contact", "Contact"]];

export default function Site({ children }: { children: React.ReactNode }) {
  return (<div className="min-h-screen flex flex-col">
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center gap-3 p-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg"><span aria-hidden className="grid place-items-center size-8 rounded-lg bg-blue-600 text-white">+</span>{hospital()}</Link>
        <Menu className="md:w-auto md:flex-row md:items-center md:ml-auto">
          {pages.map(([href, text]) => <NavLink key={href} href={href}>{text}</NavLink>)}
          <Link href="/dashboard" className="navlink font-semibold">Sign in</Link>
          <Link href="/signup" className="btn btn-accent">Register</Link>
        </Menu>
      </div>
    </header>
    <main className="flex-1">{children}</main>
    <footer className="bg-[#0b2346] text-slate-200">
      <div className="max-w-5xl mx-auto p-6 grid gap-2">
        <strong className="text-white">{hospital()}</strong>
        <p>In an emergency call 112 or go to the nearest emergency department. Do not wait for an online appointment.</p>
        <p className="flex flex-wrap gap-4">{pages.map(([href, text]) => <Link key={href} className="underline" href={href}>{text}</Link>)}</p>
      </div>
    </footer>
  </div>);
}
