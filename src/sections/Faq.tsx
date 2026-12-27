import { useState } from "react";
import { Handshake, Info, Plus, Server, TrendingUp, UserRound } from "lucide-react";
import FaqAnswer from "../components/FaqAnswer";
import { faqGroups } from "../data/faq";

const icons = [Info, UserRound, TrendingUp, Server, Handshake];

export default function Faq({ onAsk }: { onAsk: () => void }) {
  const [group, setGroup] = useState(0);
  return (
    <section id="faq" className="section-y bg-mist">
      <div className="wrap grid gap-10 lg:grid-cols-[minmax(280px,5fr)_8fr] lg:gap-20">
        <div>
          <h2 className="text-h1 text-navy">Questions airlines ask us</h2>
          <p className="mt-5 max-w-[440px] text-lead text-muted">
            Pick a topic, or{" "}
            <button type="button" onClick={onAsk} className="cursor-pointer font-bold text-blue underline underline-offset-4 hover:text-blue-60">ask the Skygrit assistant</button>.
          </p>
          <div role="group" aria-label="Topics" className="mt-8 flex flex-col items-start gap-1 lg:mt-10">
            {faqGroups.map((g, i) => { const Icon = icons[i]; return (
              <button key={g.title} type="button" aria-pressed={i === group} onClick={() => setGroup(i)} className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-4 py-3 text-left text-label transition-colors duration-200 ${i === group ? "bg-blue text-white" : "text-navy hover:bg-blue-10"}`}>
                <Icon aria-hidden className="size-5 shrink-0" />
                {g.title}
              </button>
            ); })}
          </div>
        </div>
        <div key={group} className="border-t border-blue-20">
          {faqGroups[group].items.map((f, i) => (
            <details key={f.q} open={i === 0} className="group border-b border-blue-20">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 text-h3 text-navy [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus aria-hidden className="mt-0.5 size-6 shrink-0 text-blue transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <div className="max-w-[72ch] pb-7 text-body text-muted"><FaqAnswer faq={f} /></div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
