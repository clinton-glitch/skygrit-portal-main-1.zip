import { ArrowUpRight } from "lucide-react";
import portal from "../assets/staff-portal.webp";
import logo from "../assets/skygrit-white.svg";
import { site } from "../config";
import Action from "./Action";

export default function Skygrit() {
  return (
    <section className="overflow-hidden bg-navy text-white">
      <div className="wrap grid items-center gap-12 pt-20 lg:grid-cols-[5fr_7fr] lg:gap-16 lg:pt-0">
        <div className="lg:py-28">
          <img src={logo} alt="Skygrit" width={161} height={61} loading="lazy" />
          <h2 className="mt-8 text-h1">Our first product, made for airlines</h2>
          <p className="mt-6 max-w-[46ch] text-lead text-[#cfdaec]">Skygrit is global infrastructure for everything that happens after booking. It helps airlines protect revenue, recover operations and keep passengers when flights are disrupted.</p>
          <Action to={site.skygritUrl} look="light" className="mt-9">See Skygrit<ArrowUpRight aria-hidden className="size-5" /></Action>
        </div>
        <img src={portal} alt="The Skygrit staff portal, showing refund totals, requests waiting for approval and a chart of requests" width={2000} height={1536} loading="lazy" className="h-auto w-full rounded-t-2xl lg:w-[125%] lg:max-w-none lg:translate-y-14 lg:rounded-2xl" />
      </div>
    </section>
  );
}
