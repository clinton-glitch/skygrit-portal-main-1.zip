import { useState } from "react";
import { ChevronDown, ChevronRight, Handshake, Info, MessageCircle, Server, TrendingUp, UserRound } from "lucide-react";
import FaqAnswer from "../components/FaqAnswer";
import { faqGroups } from "../data/faq";

const icons = [Info, UserRound, TrendingUp, Server, Handshake];

/* One topic, one short list, one answer at a time. On wide screens the answer sits beside the list; on phones it opens under its question. */
export default function Faq({ onAsk }: { onAsk: () => void }) {
  const [group, setGroup] = useState(0);
  const [item, setItem] = useState(0);
  const { items } = faqGroups[group];
  const chosen = items[item];

  return (
    <section id="faq" className="section-y overflow-x-clip bg-mist">
      <div className="wrap">
        <h2 className="text-center text-h1 text-navy">Questions airlines ask us</h2>

        <div role="group" aria-label="Topics" className="pill-row relative -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0 lg:mt-10 lg:gap-3">
          {faqGroups.map((g, i) => {
            const Icon = icons[i];
            return (
              <button
                key={g.title}
                type="button"
                aria-pressed={i === group}
                onClick={(e) => {
                  setGroup(i);
                  setItem(0);
                  const pill = e.currentTarget, row = pill.parentElement!;
                  row.scrollTo({ left: pill.offsetLeft - (row.clientWidth - pill.clientWidth) / 2, behavior: "smooth" });
                }}
                className={`flex min-h-12 shrink-0 cursor-pointer items-center gap-2.5 rounded-full px-5 text-label transition-colors duration-200 ${i === group ? "bg-blue text-white" : "bg-white text-navy hover:bg-blue-10"}`}
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                {g.short}
              </button>
            );
          })}
        </div>

        <div className="mx-auto mt-8 grid max-w-[1240px] gap-6 lg:mt-12 lg:grid-cols-[5fr_7fr] lg:gap-8">
          <ul key={group} className="answer-in flex flex-col gap-2">
            {items.map((f, i) => {
              const open = i === item;
              return (
                <li key={f.q} className={`rounded-2xl transition-colors duration-200 ${open ? "bg-white shadow-card" : "max-lg:bg-white"}`}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setItem(i)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-[1.0625rem] font-bold leading-snug transition-colors duration-200 lg:px-6 ${open ? "text-blue" : "text-navy hover:bg-blue-10"}`}
                    >
                      {f.q}
                      <ChevronRight aria-hidden className={`size-5 shrink-0 max-lg:hidden ${open ? "" : "text-blue-30"}`} />
                      <ChevronDown aria-hidden className={`size-5 shrink-0 transition-transform duration-200 lg:hidden ${open ? "rotate-180" : "text-blue-40"}`} />
                    </button>
                  </h3>
                  {open && <div className="answer-in px-5 pb-6 text-body text-muted lg:hidden"><FaqAnswer faq={f} /></div>}
                </li>
              );
            })}
          </ul>

          <div aria-live="polite" className="relative isolate flex min-h-[420px] flex-col justify-between gap-10 overflow-hidden rounded-[20px] bg-navy p-11 text-white max-lg:hidden xl:p-14">
            {/* The upper half of the Skygrit mark. */}
            <svg aria-hidden viewBox="0 0 316 272" className="absolute -bottom-16 -right-14 -z-10 w-[340px]">
              <path fill="var(--color-blue-80)" d="M.07 39.35 51.89 269.99c.47 2.1 3.08 2.83 4.59 1.29L315.45 4.64c2.29-2.36-.81-6.01-3.49-4.11C251.78 43.27 113.41 122 4.35 36.61 2.36 35.06-.48 36.88.07 39.35Z" />
            </svg>
            <div key={chosen.q} className="answer-in">
              <p className="text-h2">{chosen.q}</p>
              <div className="mt-6 max-w-[60ch] text-lead text-blue-10"><FaqAnswer faq={chosen} /></div>
            </div>
            <Ask onAsk={onAsk} className="bg-white text-navy hover:bg-blue-10" />
          </div>
          <Ask onAsk={onAsk} className="mx-auto bg-blue text-white hover:bg-blue-60 lg:hidden" />
        </div>
      </div>
    </section>
  );
}

function Ask({ onAsk, className }: { onAsk: () => void; className: string }) {
  return (
    <button type="button" onClick={onAsk} className={`flex min-h-13 w-fit cursor-pointer items-center gap-2.5 rounded-lg px-6 text-label transition-colors duration-200 ${className}`}>
      <MessageCircle aria-hidden className="size-5" />
      Ask something else
    </button>
  );
}
