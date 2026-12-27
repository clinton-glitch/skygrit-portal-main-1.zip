import { useState } from "react";
import type { ReactNode } from "react";
import { gsap } from "gsap";
import { Banknote, BellRing, Check, Link2, PlaneTakeoff, PlugZap, RadioTower, ScrollText, ShieldCheck, SlidersHorizontal, Ticket, Users, Wallet, Webhook } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotion } from "../lib/motion";

type TileProps = {
  icon: LucideIcon;
  title: string;
  text: string;
  className: string;
  textClass: string;
  children: ReactNode;
};

function Tile({ icon: Icon, title, text, className, textClass, children }: TileProps) {
  return (
    <article
      className={`flex flex-col justify-between gap-10 rounded-[20px] p-6 sm:p-9 lg:min-h-[430px] lg:p-11 ${className}`}
    >
      <div>
        <Icon aria-hidden className="mb-5 size-9" strokeWidth={1.75} />
        <h3 className="text-h2">{title}</h3>
        <p className={`mt-3.5 ${textClass}`}>{text}</p>
      </div>
      {children}
    </article>
  );
}

const choices: [string, string, LucideIcon][] = [
  ["New flight", "Recommended first", PlaneTakeoff],
  ["Travel voucher", "For another trip", Ticket],
  ["Refund", "Always available", Banknote],
];

/* Each rule, whether it starts on, and what happens when it is on or off. */
const rules: [string, boolean, string, string][] = [
  ["Approve small refunds automatically", true, "Small refunds go through on their own.", "Staff check every small refund."],
  ["Send large refunds to a manager", true, "A manager signs off the large ones.", "Any staff member can sign off large ones."],
  ["Offer a hotel after a long delay", false, "After a long delay, passengers see a hotel offer.", "After a long delay, passengers ask staff for a hotel."],
];

const systems: [string, LucideIcon][] = [
  ["Passenger service system", Users],
  ["Flight information system", RadioTower],
  ["Your own tools, by REST API", Webhook],
];

const log: [string, string, string, LucideIcon][] = [
  ["Refund approved", "REQ-10001", "09:05", Check],
  ["Policy updated", "Economy refunds", "08:58", ScrollText],
  ["Passengers alerted", "SG-402", "08:31", BellRing],
];

export default function Benefits() {
  const [on, setOn] = useState(rules.map((r) => r[1]));
  const root = useMotion<HTMLElement>((el) => {
    const $ = gsap.utils.selector(el);
    const when = (name: string) => ({ trigger: $(`[data-list=${name}]`)[0], start: "top 82%", once: true });
    /* The recommended choice comes to the front of the other two. */
    gsap.timeline({ scrollTrigger: when("choices") })
      .from($("[data-list=choices] > li"), { opacity: 0, y: 40, stagger: 0.12 })
      .fromTo($("[data-list=choices] > li:first-child"), { scale: 1 }, { scale: 1.05, duration: 0.3, yoyo: true, repeat: 1, ease: "power2.inOut" });
    /* The switches turn on one after the other. */
    setOn(rules.map(() => false));
    let touched = false;
    $("[data-list=rules]")[0].addEventListener("click", () => { touched = true; }, { once: true });
    ScrollTrigger.create({ ...when("rules"), onEnter: () => rules.forEach((r, i) => {
      if (r[1]) gsap.delayedCall(0.5 + i * 0.45, () => { if (!touched) setOn((now) => now.map((v, n) => (n === i ? true : v))); });
    }) });
    /* Each system plugs in along the same line. */
    gsap.timeline({ scrollTrigger: when("systems") })
      .from($("[data-list=systems] > li"), { opacity: 0, x: -40, stagger: 0.18 })
      .from($("[data-plug]"), { scale: 0, rotation: -90, stagger: 0.18, duration: 0.45, ease: "back.out(2.5)" }, 0.45);
    /* The log fills up from the oldest entry to the newest. */
    gsap.from($("[data-list=log] > li"), { opacity: 0, y: -26, stagger: { each: 0.35, from: "end" }, scrollTrigger: when("log") });
  });
  return (
    <section ref={root} id="benefits" className="section-y overflow-x-clip bg-white">
      <div className="wrap">
        <h2 className="text-h1 text-navy">What your airline gets</h2>

        <div className="mt-10 grid gap-5 lg:mt-16 lg:grid-cols-12 lg:gap-6">
          <Tile
            icon={Wallet}
            title="Keep more cash in the business"
            text="Rebooking offers and travel vouchers give passengers a good reason not to ask for their money back."
            className="bg-blue text-white lg:col-span-7"
            textClass="text-body text-blue-10"
          >
            <ul data-list="choices" className="grid gap-3 sm:grid-cols-3">
              {choices.map(([name, note, Icon], i) => (
                <li key={name} className={`rounded-xl px-5 py-5 ${i === 0 ? "bg-white" : "bg-blue-60"}`}>
                  <Icon aria-hidden className={`mb-3 size-6 ${i === 0 ? "text-blue" : "text-blue-20"}`} />
                  <p className={`text-h3 ${i === 0 ? "text-navy" : ""}`}>{name}</p>
                  <p className={`mt-1 text-caption ${i === 0 ? "text-muted" : "text-blue-10"}`}>{note}</p>
                </li>
              ))}
            </ul>
          </Tile>

          <Tile
            icon={SlidersHorizontal}
            title="Your rules, not ours"
            text="Set approval limits, workflows and message templates that match how you work."
            className="bg-navy text-white lg:col-span-5"
            textClass="text-body text-blue-10"
          >
            <div>
              <p className="mb-3 text-caption text-blue-20">Try the switches</p>
              <ul data-list="rules" className="space-y-2.5">
                {rules.map(([rule], i) => (
                  <li key={rule}>
                    <button type="button" role="switch" aria-checked={on[i]} onClick={() => setOn(on.map((v, n) => (n === i ? !v : v)))} className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-[10px] bg-blue-80 px-5 py-4 text-left text-label transition-colors duration-200 hover:bg-blue-70">
                      {rule}
                      <span aria-hidden className={`flex h-6 w-11 shrink-0 rounded-full p-[3px] transition-colors duration-300 ${on[i] ? "bg-teal" : "bg-muted"}`}>
                        <span className={`size-4.5 rounded-full bg-white transition-transform duration-300 ${on[i] ? "translate-x-5" : ""}`} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-5 min-h-[6.4em] text-body text-white sm:min-h-[4.8em]">
                {rules.map((r, i) => <span key={r[0]}>{on[i] ? r[2] : r[3]} </span>)}
              </p>
            </div>
          </Tile>

          <Tile
            icon={PlugZap}
            title="Fits what you already run"
            text="Skygrit connects to the systems your airline depends on."
            className="bg-blue-10 text-navy lg:col-span-5"
            textClass="text-body text-ink"
          >
            <ul data-list="systems" className="space-y-2.5">
              {systems.map(([s, Icon]) => (
                <li key={s} className="flex items-center justify-between gap-4 rounded-[10px] bg-white px-5 py-4 text-label"><span className="flex items-center gap-3"><Icon aria-hidden className="size-5 shrink-0 text-blue" />{s}</span><Link2 aria-hidden data-plug className="size-5 shrink-0 text-teal" /></li>
              ))}
            </ul>
          </Tile>

          <Tile
            icon={ShieldCheck}
            title="Every action is on record"
            text="Encrypted data, role-based access and a full audit trail, ready for regulatory reporting."
            className="bg-teal text-white lg:col-span-7"
            textClass="text-h3 max-lg:text-[1.5rem]"
          >
            <ul data-list="log" className="divide-y divide-line rounded-xl bg-white px-5 py-2 text-ink sm:px-6">
              {log.map(([action, item, time, Icon]) => (
                <li key={action} className="grid grid-cols-[1fr_auto] gap-x-4 py-4 sm:grid-cols-[1fr_1fr_auto]">
                  <span className="flex items-center gap-3 text-label text-navy"><Icon aria-hidden className="size-5 shrink-0 text-teal" />{action}</span>
                  <span className="text-caption text-muted max-sm:row-start-2 max-sm:pl-8">{item}</span>
                  <span className="text-caption text-muted">{time}</span>
                </li>
              ))}
            </ul>
          </Tile>
        </div>
      </div>
    </section>
  );
}
