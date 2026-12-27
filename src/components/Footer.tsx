import type { FormEvent } from "react";
import { Handshake, Mail, MessageCircle, Send } from "lucide-react";
import { Link } from "react-router-dom";
import { nav, site, social } from "../config";
import { Logo } from "./Logo";

const link = "inline-block py-1.5 text-lilac hover:text-white";
const iconLink = "flex w-fit max-w-full items-center gap-2.5 py-1.5 text-lilac hover:text-white";
const icon = "size-5 shrink-0";

export default function Footer() {
  // No newsletter service is connected yet, so this opens an email to the team.
  function subscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = new FormData(e.currentTarget).get("email");
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent("June newsletter")}&body=${encodeURIComponent(`Please add ${address} to the June newsletter.`)}`;
  }
  return (
    <footer className="bg-plum pb-10 pt-20 text-white">
      <div className="wrap">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1.2fr_1fr] lg:gap-16">
          <form onSubmit={subscribe} className="max-w-md">
            <label htmlFor="newsletter" className="text-h2">Get news from June once a month</label>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <input id="newsletter" name="email" type="email" required autoComplete="email" placeholder="Your email" className="h-14 w-full min-w-0 rounded-xl sm:w-auto sm:flex-1 bg-plum-2 px-4 text-white placeholder:text-lilac" />
              <button className="flex h-14 items-center justify-center gap-2 rounded-xl bg-violet px-6 font-semibold text-ink hover:bg-lilac"><Send aria-hidden className="size-5" />Subscribe</button>
            </div>
          </form>
          <nav aria-label="Footer"><p className="mb-2 font-semibold">Company</p><ul>{nav.map((n) => <li key={n.to}><Link to={n.to} className={link}>{n.label}</Link></li>)}<li><a href={site.skygritUrl} target="_blank" rel="noreferrer" className={link}>Skygrit</a></li></ul></nav>
          <div><p className="mb-2 font-semibold">Contact</p><ul><li><a href={`mailto:${site.email}`} className={iconLink}><Mail aria-hidden className={icon} />{site.email}</a></li><li><a href={`mailto:${site.partnerships}`} className={iconLink}><Handshake aria-hidden className={icon} />{site.partnerships}</a></li><li><a href={site.whatsappUrl} target="_blank" rel="noreferrer" className={iconLink}><MessageCircle aria-hidden className={icon} />WhatsApp {site.phone}</a></li></ul></div>
          <div><p className="mb-2 font-semibold">Follow June</p><ul>{social.map((s) => <li key={s.href}><a href={s.href} target="_blank" rel="noreferrer" className={iconLink}><img src={s.icon} alt="" className="size-5" />{s.label}</a></li>)}</ul></div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-plum-3 pt-8"><Logo className="h-9 w-auto" /><p className="text-lilac">© 2026 June Infrastructure Technology Limited</p></div>
      </div>
    </footer>
  );
}
