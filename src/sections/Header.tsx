import { useState } from "react";
import { Menu, X } from "lucide-react";
import logo from "../assets/logo-white.svg";
import ButtonLink from "../components/ButtonLink";
import { navLinks, site } from "../config";

export default function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header
      className="relative z-20"
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <div className="wrap flex items-center justify-between py-5 lg:py-7">
        <a href="#top" aria-label="Skygrit home">
          <img src={logo} alt="Skygrit" width={161} height={61} className="h-12 w-auto lg:h-[61px]" />
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex xl:gap-10">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="py-3 text-label text-blue-10 hover:text-white">
              {l.label}
            </a>
          ))}
          <ButtonLink href={site.demoUrl} look="secondary">
            Request a demo
          </ButtonLink>
        </nav>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="grid size-12 place-items-center rounded-lg text-white inset-ring-[1.5px] inset-ring-blue-40 lg:hidden"
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full flex flex-col border-t border-blue-70 bg-navy px-5 pb-8 shadow-screen lg:hidden"
        >
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={close}
              className="border-b border-blue-70 py-4 text-label text-white"
            >
              {l.label}
            </a>
          ))}
          <ButtonLink href={site.demoUrl} className="mt-6">
            Request a demo
          </ButtonLink>
        </nav>
      )}
    </header>
  );
}
