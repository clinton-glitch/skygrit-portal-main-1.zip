import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import logo from "../assets/logo-white.svg";
import ButtonLink from "../components/ButtonLink";
import { navLinks, site } from "../config";

export default function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  /* After the first screen the menu tucks away on the way down and comes back on the way up. */
  const [bar, setBar] = useState<"top" | "shown" | "hidden">("top");
  const [current, setCurrent] = useState("");
  useEffect(() => {
    let last = scrollY;
    const check = () => {
      const y = scrollY;
      if (y < 40) setBar("top");
      else if (Math.abs(y - last) > 6) setBar(y > last && y > 500 ? "hidden" : "shown");
      if (Math.abs(y - last) > 6 || y < 40) last = y;
      const past = navLinks.filter((l) => (document.querySelector(l.href)?.getBoundingClientRect().top ?? 1e6) < innerHeight * 0.4);
      setCurrent(past.at(-1)?.href ?? "");
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 transition-[translate,background-color] duration-300 focus-within:translate-y-0 ${bar === "top" ? "" : "bg-navy shadow-card"} ${bar === "hidden" && !open ? "-translate-y-full" : ""}`}
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <div className={`wrap flex items-center justify-between transition-[padding] duration-300 py-4 ${bar === "top" ? "lg:py-7" : "lg:py-3"}`}>
        <a href="#top" aria-label="Skygrit home">
          <img src={logo} alt="Skygrit" width={161} height={61} className="h-12 w-auto lg:h-[61px]" />
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex xl:gap-10">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} aria-current={current === l.href || undefined} className={`border-b-2 py-3 text-label transition-colors duration-200 hover:text-white ${current === l.href ? "border-teal text-white" : "border-transparent text-blue-10"}`}>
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
