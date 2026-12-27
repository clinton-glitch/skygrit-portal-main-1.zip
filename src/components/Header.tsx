import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, Menu, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { nav, site } from "../config";
import Action from "./Action";
import { Logo } from "./Logo";

export default function Header() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <header className="sticky top-0 z-40 bg-plum text-white" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <div className="wrap flex h-20 items-center justify-between">
        <Link to="/" aria-label="June home"><Logo className="h-10 w-auto" /></Link>
        <nav aria-label="Main" className="hidden items-center gap-9 md:flex">
          {nav.map((n) => <NavLink key={n.to} to={n.to} className={({ isActive }) => `border-b-2 py-2 font-medium transition-colors ${isActive ? "border-violet" : "border-transparent hover:border-plum-3"}`}>{n.label}</NavLink>)}
          <a href={site.skygritUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 border-b-2 border-transparent py-2 font-medium transition-colors hover:border-plum-3">Skygrit<ArrowUpRight aria-hidden className="size-4.5" /></a>
          <Action to={site.demoUrl} look="light" className="min-h-12! px-5!"><CalendarDays aria-hidden className="size-5" />Book a demo</Action>
        </nav>
        <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="grid size-12 place-items-center rounded-xl bg-plum-2 md:hidden">
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>{open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="menu" aria-label="Main" className="wrap absolute inset-x-0 top-20 flex h-[calc(100dvh-5rem)] flex-col bg-plum pb-8 md:hidden">
          {[{ label: "Home", to: "/" }, ...nav].map((n) => <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="border-b border-plum-3 py-5 text-h2">{n.label}</Link>)}
          <a href={site.skygritUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between border-b border-plum-3 py-5 text-h2">Skygrit<ArrowUpRight aria-hidden /></a>
          <Action to={site.demoUrl} className="mt-auto"><CalendarDays aria-hidden className="size-5" />Book a demo</Action>
        </nav>
      )}
    </header>
  );
}
