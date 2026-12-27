import { Eye, Gauge, PiggyBank, ShieldCheck, Target, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import handshake from "../assets/handshake.webp";
import meeting from "../assets/meeting.webp";
import Closing from "../components/Closing";
import IconTile from "../components/IconTile";
import { Mark } from "../components/Logo";

const PILLARS: [string, string, LucideIcon][] = [
  ["Speed", "Launch products in weeks, not months.", Gauge],
  ["Affordability", "Cut development and infrastructure costs by 60 to 70%.", PiggyBank],
  ["Scalability", "Go from first version to enterprise without rebuilding.", TrendingUp],
  ["Trust", "Compliance and security at every layer.", ShieldCheck],
];

export default function About() {
  return (
    <>
      <section className="overflow-hidden bg-plum text-white">
        <div className="wrap grid items-center gap-10 py-16 lg:grid-cols-[8fr_4fr] lg:py-24">
          <div><h1 className="text-display">We build what modern business runs on</h1><p className="mt-7 max-w-[52ch] text-lead text-lilac">June is a cloud platform for builders and businesses. Think of us as the CTO you never see.</p></div>
          <Mark className="hidden h-[360px] w-auto justify-self-end lg:block" />
        </div>
      </section>
      <section className="section-y bg-white">
        <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-24">
          <img src={handshake} alt="A business owner shaking hands across a meeting table" width={684} height={1000} loading="lazy" className="aspect-[4/5] w-full rounded-2xl object-cover object-top" />
          <div className="self-center">
            <h2 className="text-h1">June began with a simple truth</h2>
            <div className="mt-7 max-w-[58ch] space-y-5 text-lead text-soft">
              <p>Founders and businesses spend too much time and money building the same things: payments, identity, workflows, CRM and compliance.</p>
              <p>Core systems should help you grow and leave you free to look after customers. So we built them once, properly, for everyone.</p>
              <p>With ready-made APIs, plug-in modules and enterprise-grade security, you can launch any venture and scale it with confidence.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="grid lg:grid-cols-2">
        <div className="bg-lilac px-[clamp(1.25rem,4vw,3.5rem)] py-16 lg:py-24"><IconTile icon={Target} className="bg-plum text-white" /><h2 className="mt-6 text-h1">Our mission</h2><p className="mt-6 max-w-[44ch] text-lead">Give founders and businesses secure, high-performance digital infrastructure to build, launch and scale without starting from scratch.</p></div>
        <div className="bg-deep px-[clamp(1.25rem,4vw,3.5rem)] py-16 text-white lg:py-24"><IconTile icon={Eye} className="bg-white text-deep" /><h2 className="mt-6 text-h1">Our vision</h2><p className="mt-6 max-w-[44ch] text-lead">Power businesses everywhere with the scalable technology every founder, small business and enterprise needs to thrive.</p></div>
      </section>
      <section className="section-y bg-white">
        <div className="wrap">
          <h2 className="text-h1">What we hold to</h2>
          <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-24">
            <dl className="grid content-start gap-10 sm:grid-cols-2">{PILLARS.map(([t, d, icon]) => <div key={t}><IconTile icon={icon} /><dt className="mt-5 text-h2 text-deep">{t}</dt><dd className="mt-3 text-body text-soft">{d}</dd></div>)}</dl>
            <img src={meeting} alt="A team planning a project around a desk" width={1000} height={667} loading="lazy" className="h-auto w-full rounded-2xl" />
          </div>
        </div>
      </section>
      <Closing title="Build with us" text="Whether you have an idea or a company of thousands, start with a conversation." />
    </>
  );
}
