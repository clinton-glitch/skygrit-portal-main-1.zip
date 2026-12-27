import type { FormEvent } from "react";
import { Mail, MessageCircle, Send } from "lucide-react";
import logo from "../assets/logo-white.svg";
import xIcon from "../assets/x.svg";
import instagramIcon from "../assets/instagram.svg";
import linkedinIcon from "../assets/linkedin.svg";
import { navLinks, site } from "../config";

const social = [
  { label: "Skygrit on X", icon: xIcon, href: site.xUrl },
  { label: "Skygrit on Instagram", icon: instagramIcon, href: site.instagramUrl },
  { label: "Skygrit on LinkedIn", icon: linkedinIcon, href: site.linkedinUrl },
];

const legal = [
  { label: "Privacy Policy", href: site.privacyUrl },
  { label: "Terms & Conditions", href: site.termsUrl },
];

const link = "inline-block whitespace-nowrap py-1.5 text-caption text-blue-20";

export default function Footer() {
  // No newsletter service is connected yet, so this opens an email to the team.
  function subscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = new FormData(e.currentTarget).get("email");
    const subject = encodeURIComponent("Skygrit newsletter");
    const body = encodeURIComponent(`Please add ${address} to the Skygrit newsletter.`);
    window.location.href = `mailto:${site.email}?subject=${subject}&body=${body}`;
  }

  return (
    <footer className="bg-navy pb-10 pt-16 lg:pt-20">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-12 xl:flex-row">
          <div>
            <img src={logo} alt="Skygrit" width={161} height={61} loading="lazy" />
            <p className="mt-4 text-body text-blue-10">
              Global post-booking infrastructure for airlines, by June.
            </p>
            <p className="mt-4 text-caption text-blue-20">
              <a href={site.demoUrl} className="flex w-fit items-center gap-2.5 py-1.5 hover:text-white"><Mail aria-hidden className="size-5" />{site.partnerships}</a>
              <a href={site.whatsappUrl} target="_blank" rel="noreferrer" className="flex w-fit items-center gap-2.5 py-1.5 hover:text-white"><MessageCircle aria-hidden className="size-5" />WhatsApp +234 705 024 7379</a>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-[auto_auto_1fr] md:gap-x-10 lg:gap-x-20">
            <nav aria-label="Footer">
              <p className="mb-2 text-label text-white">Skygrit</p>
              <ul>
                {navLinks.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className={`${link} hover:text-white`}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <p className="mb-2 text-label text-white">Legal</p>
              <ul>
                {legal.map((l) => (
                  <li key={l.label}>
                    {l.href ? (
                      <a href={l.href} className={`${link} hover:text-white`}>{l.label}</a>
                    ) : (
                      <span className={link}>{l.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <form onSubmit={subscribe} className="max-md:col-span-2">
              <label htmlFor="newsletter" className="text-label text-white">
                Get our newsletter
              </label>
              <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="newsletter"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Your work email"
                  className="h-14 w-full rounded-lg px-4 text-base text-white inset-ring inset-ring-blue-40 placeholder:text-blue-20 sm:w-[250px]"
                />
                <button
                  type="submit"
                  className="flex h-14 cursor-pointer items-center justify-center gap-2.5 rounded-lg bg-white px-7 text-label text-navy transition-colors duration-200 hover:bg-blue-10"
                >
                  <Send aria-hidden className="size-5" />
                  Subscribe
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-blue-70 pt-6">
          <p className="text-caption text-blue-20">© 2026 June Infrastructure Technology Limited</p>
          <ul className="flex gap-1">
            {social.map((s) => {
              const icon = <img src={s.icon} alt="" width={24} height={24} />;
              return (
                <li key={s.label}>
                  {s.href ? (
                    <a href={s.href} aria-label={s.label} target="_blank" rel="noreferrer" className="grid size-11 place-items-center">{icon}</a>
                  ) : (
                    <span aria-hidden className="grid size-11 place-items-center">{icon}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </footer>
  );
}
