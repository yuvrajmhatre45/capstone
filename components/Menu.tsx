"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
// Always visible on wide screens; behind a button on phones, closing after each page change.
export default function Menu({ children, className = "", at = "md" }: { children: React.ReactNode; className?: string; at?: "md" | "lg" }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (<>
    <button type="button" className={`ml-auto rounded border border-current px-3 py-1 ${at === "lg" ? "lg:hidden" : "md:hidden"}`} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
    <nav aria-label="Main" className={`${open ? "flex" : "hidden"} w-full flex-col gap-1 ${at === "lg" ? "lg:flex" : "md:flex"} ${className}`}>{children}</nav>
  </>);
}
