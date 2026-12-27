import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Plane } from "lucide-react";

type Moment = {
  who: "Your airline" | "Your passenger";
  title: string;
  text: string;
  dot: string;
  example: ReactNode;
};

const card = "rounded-2xl p-6 shadow-card sm:px-7";

const moments: Moment[] = [
  {
    who: "Your airline",
    title: "Skygrit picks up the cancellation",
    text: "No one has to spot it or start a list by hand.",
    dot: "border-error",
    example: (
      <div className={`${card} bg-white`}>
        <p className="flex items-center gap-2.5 text-label">
          <span className="size-3 rounded-full bg-error" aria-hidden /> Cancelled
        </p>
        <p className="mt-3 text-h3 text-navy">SG-402, Lagos to Abuja</p>
        <p className="mt-2 text-caption text-muted">Passengers are being told now</p>
      </div>
    ),
  },
  {
    who: "Your passenger",
    title: "An alert arrives with real options",
    text: "By email, SMS or WhatsApp, with a link to act on it.",
    dot: "border-blue",
    example: (
      <div className={`${card} bg-blue-90`}>
        <p className="text-label text-blue-20">SMS from your airline</p>
        <p className="mt-3 text-body text-white">
          Flight SG-402 to Abuja is cancelled. Choose what happens next.
        </p>
      </div>
    ),
  },
  {
    who: "Your passenger",
    title: "They choose what suits them",
    text: "A new flight, a refund, a hotel or compensation.",
    dot: "border-blue",
    example: (
      <ul className={`${card} space-y-2.5 bg-white`}>
        {["Take the 10:00 flight tomorrow", "Ask for a refund", "Ask for a hotel"].map(
          (option, i) => (
            <li
              key={option}
              className={`flex items-center gap-3 rounded-[10px] px-4 py-3.5 text-label ${
                i === 0 ? "text-navy inset-ring-2 inset-ring-blue" : "text-muted inset-ring inset-ring-line"
              }`}
            >
              <span
                aria-hidden
                className={`size-4.5 shrink-0 rounded-full ${
                  i === 0 ? "border-[5.5px] border-blue" : "border-[1.5px] border-grey-30"
                }`}
              />
              {option}
            </li>
          ),
        )}
      </ul>
    ),
  },
  {
    who: "Your airline",
    title: "Your rules approve it, or your staff do",
    text: "You decide which requests need a person.",
    dot: "border-blue",
    example: (
      <div className={`${card} bg-white`}>
        <p className="flex justify-between gap-4">
          <span className="text-label">Refund request</span>
          <span className="text-caption text-muted">REQ-10001</span>
        </p>
        <p className="mt-3 text-h2 text-navy">
          <span className="font-sans font-bold">₦</span>534,000
        </p>
        {/* A picture of the staff screen, so these are not real buttons. */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-center text-label" aria-hidden>
          <span className="rounded-lg py-3 inset-ring inset-ring-line">Decline</span>
          <span className="rounded-lg bg-blue py-3 text-white">Approve</span>
        </div>
      </div>
    ),
  },
  {
    who: "Your passenger",
    title: "They know where they stand",
    text: "Every request can be tracked, right to the end.",
    dot: "border-success",
    example: (
      <ul className={`${card} space-y-3.5 bg-white`}>
        {[
          ["Submitted", "08:41"],
          ["In review", "08:52"],
          ["Approved", "09:05"],
        ].map(([step, time]) => (
          <li key={step} className="flex items-center gap-3 text-label">
            <span
              aria-hidden
              className={`size-3 rounded-full ${step === "Approved" ? "bg-success" : "bg-blue"}`}
            />
            {step}
            <span className="ml-auto text-caption font-normal text-muted">{time}</span>
          </li>
        ))}
      </ul>
    ),
  },
];

/* Moves the plane down the route as the reader scrolls. The route behind it turns solid. */
function useRoute() {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const move = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      el.style.setProperty("--flown", String(Math.min(1, Math.max(0, (innerHeight * 0.6 - top) / height))));
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(move); };
    move();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", queue); removeEventListener("resize", queue); };
  }, []);
  return list;
}

export default function HowItWorks() {
  const list = useRoute();
  return (
    <section id="how-it-works" className="section-y bg-mist">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <h2 className="text-h1 text-navy">Follow one cancelled flight</h2>
          <p className="max-w-[460px] text-lead text-muted">
            The passenger makes the choices. Your rules do the work in between.
          </p>
        </div>

        <div ref={list} className="relative mt-12 lg:mt-16">
        <div aria-hidden className="route-flown pointer-events-none absolute inset-y-0 left-[9px] z-10 w-[2.5px] lg:left-1/2 lg:-translate-x-1/2">
          <span className="absolute inset-x-0 top-0 h-full origin-top scale-y-[var(--flown,0)] bg-blue" />
          <span className="absolute left-1/2 top-[calc(var(--flown,0)*100%)] grid size-9 -translate-1/2 place-items-center rounded-full bg-blue text-white"><Plane className="size-5 rotate-[135deg]" /></span>
        </div>
        <ol>
          {moments.map((m, i) => {
            const cardLeft = m.who === "Your airline";
            const line =
              i === 0 ? "top-1/2 bottom-0 max-lg:top-3" : i === moments.length - 1 ? "top-0 bottom-1/2 max-lg:bottom-auto max-lg:h-3" : "inset-y-0";
            return (
              <li
                key={m.title}
                className="relative pb-12 pl-11 last:pb-0 lg:grid lg:grid-cols-[1fr_200px_1fr] lg:items-center lg:py-7 lg:pl-0 lg:last:pb-7"
              >
                <span
                  aria-hidden
                  className={`route-line absolute left-[9px] w-[2.5px] lg:left-1/2 lg:-translate-x-1/2 ${line}`}
                />
                <span
                  aria-hidden
                  className={`absolute left-0 top-1 z-[11] size-5.5 rounded-full border-5 bg-white lg:left-1/2 lg:top-1/2 lg:-translate-1/2 ${m.dot}`}
                />
                <div
                  className={`lg:row-start-1 ${
                    cardLeft ? "lg:col-start-3" : "lg:col-start-1 lg:text-right"
                  }`}
                >
                  <p className="text-label text-blue">{m.who}</p>
                  <h3 className="mt-2 text-h2 text-navy">{m.title}</h3>
                  <p className="mt-2 text-body text-muted">{m.text}</p>
                </div>
                <div
                  className={`mt-5 w-full max-w-[500px] lg:row-start-1 lg:mt-0 ${
                    cardLeft ? "lg:col-start-1 lg:justify-self-end" : "lg:col-start-3"
                  }`}
                >
                  {m.example}
                </div>
              </li>
            );
          })}
        </ol>
        </div>
      </div>
    </section>
  );
}
