import { useState } from "react";
import type { FormEvent } from "react";
import { Handshake, Mail, MessageCircle, Send } from "lucide-react";
import { site } from "../config";

const TOPICS = ["A demo", "Starting a new product", "Skygrit for airlines", "Partnership", "Something else"];
const field = "mt-2 w-full rounded-xl bg-mist px-4 text-[1.0625rem] text-ink inset-ring-2 inset-ring-transparent focus:inset-ring-deep focus:outline-none";
const ways = [
  { icon: Mail, name: "General questions", text: site.email, href: `mailto:${site.email}` },
  { icon: Handshake, name: "Partnerships", text: site.partnerships, href: site.partnerUrl },
  { icon: MessageCircle, name: "WhatsApp", text: site.phone, href: site.whatsappUrl },
];

export default function Contact() {
  const [sent, setSent] = useState(false);
  // No form service is connected yet, so this writes the email for the visitor to send.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const subject = encodeURIComponent(`${f.get("topic")}: ${f.get("name")}`);
    const body = encodeURIComponent(`${f.get("message")}\n\n${f.get("name")}\n${f.get("email")}`);
    window.location.href = `mailto:${site.email}?subject=${subject}&body=${body}`;
    setSent(true);
  }
  return (
    <section className="bg-white">
      <div className="grid lg:grid-cols-[5fr_7fr]">
        <div className="bg-plum px-[clamp(1.25rem,4vw,3.5rem)] py-16 text-white lg:py-24">
          <h1 className="text-display">Let's build it together</h1>
          <p className="mt-7 max-w-[38ch] text-lead text-lilac">Tell us where you are and what you need. The right person will get back to you.</p>
          <ul className="mt-12 space-y-7">{ways.map(({ icon: Icon, ...w }) => <li key={w.name}><a href={w.href} {...(w.href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className="group flex items-center gap-4"><span className="grid size-13 shrink-0 place-items-center rounded-xl bg-violet text-ink"><Icon aria-hidden /></span><span className="min-w-0"><span className="block text-lilac">{w.name}</span><span className="block font-semibold break-words group-hover:underline">{w.text}</span></span></a></li>)}</ul>
        </div>
        <form onSubmit={submit} className="px-[clamp(1.25rem,4vw,3.5rem)] py-16 lg:py-24 lg:pl-20">
          <div className="max-w-2xl space-y-7">
            <h2 className="text-h1">Send us a message</h2>
            <div className="grid gap-7 sm:grid-cols-2">
              <label className="font-semibold">Your name<input name="name" required autoComplete="name" className={`${field} h-14 font-normal`} /></label>
              <label className="font-semibold">Email<input name="email" type="email" required autoComplete="email" className={`${field} h-14 font-normal`} /></label>
            </div>
            <label className="block font-semibold">What is it about?<select name="topic" className={`${field} h-14 font-normal`}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="block font-semibold">Message<textarea name="message" required rows={6} className={`${field} py-3.5 font-normal`} /></label>
            <button className="inline-flex min-h-14 items-center gap-2.5 rounded-xl bg-deep px-8 text-[1.0625rem] font-semibold text-white hover:bg-plum-3"><Send aria-hidden className="size-5" />Write email</button>
            <p role="status" className="text-body text-soft">{sent ? <>Your email app should have opened with the message ready to send. If it didn't, write to <a href={`mailto:${site.email}`} className="font-semibold text-deep underline">{site.email}</a>.</> : "This opens your email app with everything filled in."}</p>
          </div>
        </form>
      </div>
    </section>
  );
}
