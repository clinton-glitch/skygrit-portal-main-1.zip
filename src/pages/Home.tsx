import { useState } from "react";
import { ArrowRight, CalendarDays, Contact, CreditCard, Fingerprint, PiggyBank, Rocket, ShieldCheck, TrendingUp, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import team from "../assets/team.webp";
import Action from "../components/Action";
import Closing from "../components/Closing";
import IconTile from "../components/IconTile";
import { Mark } from "../components/Logo";
import Skygrit from "../components/Skygrit";
import Stages from "../components/Stages";
import { site } from "../config";
import { partIcons, solutions } from "../content";

const SYSTEMS: [string, LucideIcon][] = [["Payments", CreditCard], ["Identity", Fingerprint], ["Workflows", Workflow], ["CRM", Contact], ["Compliance", ShieldCheck]];
const REASONS: [string, string, LucideIcon][] = [
  ["Build faster", "Go from idea to working product in weeks, not months.", Rocket],
  ["Spend less", "Cut infrastructure costs by up to 70% with better use of resources.", PiggyBank],
  ["Grow without rebuilding", "The same base carries you from first version to enterprise.", TrendingUp],
  ["Stay compliant", "NDPR, GDPR, ISO 27001 and PCI-DSS are part of the foundation, not an extra.", ShieldCheck],
];

export default function Home() {
  const [active, setActive] = useState(0);
  const chosen = solutions[active];
  return (
    <>
      <section className="overflow-hidden bg-plum text-white">
        <div className="wrap grid items-center gap-10 pt-10 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[7fr_5fr] lg:gap-6 lg:py-10">
          <div>
            <h1 className="text-display">The digital backbone for Africa's next billion-dollar companies</h1>
            <p className="mt-7 max-w-[48ch] text-lead text-lilac">June gives you the core systems every business needs, ready to build on. Launch sooner, and grow on the same base.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row"><Action to={site.demoUrl}><CalendarDays aria-hidden className="size-5" />Book a demo</Action><Action to="/solutions" look="outline">Explore solutions<ArrowRight aria-hidden className="size-5" /></Action></div>
          </div>
          <Mark build active={active} onPick={setActive} className="mx-auto h-[340px] w-auto max-w-full sm:h-[440px] lg:h-[min(640px,calc(100svh-9rem),46vw)]" />
        </div>
        <div className="wrap pb-16 pt-8 lg:pb-20 lg:pt-4">
          <div role="group" aria-label="What June provides" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {solutions.map((s, i) => (
              <button key={s.id} type="button" aria-pressed={i === active} onClick={() => setActive(i)} className={`flex cursor-pointer items-center gap-3 rounded-xl px-5 py-4 text-left text-h2 transition-colors duration-200 max-sm:gap-2.5 max-sm:px-3.5 max-sm:text-[1.125rem]! ${i === active ? "bg-violet text-ink" : "bg-plum-2 hover:bg-plum-3"}`}><s.icon aria-hidden className="size-6 shrink-0 max-sm:size-5" />{s.name}</button>
            ))}
          </div>
          <div aria-live="polite" className="mt-6 grid gap-x-12 gap-y-3 lg:grid-cols-2"><p className="max-w-[52ch] text-lead">{chosen.text}</p><ul className="flex flex-wrap content-start gap-x-7 gap-y-2.5 text-lead text-lilac">{chosen.parts.map((p) => { const Icon = partIcons[p]; return <li key={p} className="flex items-center gap-2.5"><Icon aria-hidden className="size-5" />{p}</li>; })}</ul></div>
        </div>
      </section>

      <section className="section-y bg-white">
        <div className="wrap grid gap-14 lg:grid-cols-[6fr_5fr] lg:gap-24">
          <div>
            <h2 className="text-h1">Every company builds these from scratch. You don't have to.</h2>
            <p className="mt-6 max-w-[52ch] text-lead text-soft">Founders spend too much time and money on the same core systems before they can serve one customer. June has them ready, as APIs and plug-in modules, so your team can work on what makes you different.</p>
            <img src={team} alt="Three developers working at their computers" width={1200} height={800} loading="lazy" className="mt-10 h-auto w-full rounded-2xl" />
          </div>
          <ul className="flex flex-col justify-between">
            {SYSTEMS.map(([s, icon]) => <li key={s} className="flex items-center justify-between gap-4 border-b-2 border-line py-5 text-h1 text-deep first:pt-0 last:border-0"><span className="flex items-center gap-5 max-sm:gap-4 max-[359px]:gap-3"><IconTile icon={icon} />{s}</span><span className="rounded-lg bg-mist px-3 py-1.5 font-sans max-[359px]:hidden text-base font-semibold tracking-normal text-deep">Ready</span></li>)}
          </ul>
        </div>
      </section>

      <section className="bg-mist pt-[clamp(4.5rem,9vw,9rem)] max-lg:pb-20">
        <div className="wrap">
          <div className="mb-12 flex flex-col justify-between gap-5 lg:mb-4 lg:flex-row lg:items-start"><h2 className="max-w-[14ch] text-h1">Start small. Stay as you grow.</h2></div>
          <Stages />
        </div>
      </section>

      <Skygrit />

      <section className="section-y bg-white">
        <div className="wrap grid gap-12 lg:grid-cols-[4fr_8fr] lg:gap-20">
          <h2 className="text-h1">Why teams choose June</h2>
          <dl className="grid gap-x-12 gap-y-12 sm:grid-cols-2">{REASONS.map(([t, d, icon]) => <div key={t}><IconTile icon={icon} /><dt className="mt-5 text-h2 text-deep">{t}</dt><dd className="mt-3 max-w-[38ch] text-body text-soft">{d}</dd></div>)}</dl>
        </div>
      </section>

      <Closing title="Tell us what you want to build" text="We'll show you which parts are already done, and what it takes to launch." />
    </>
  );
}
