import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Banknote, BedDouble, Check, MessageSquareText, Plane, Headset, UserRound } from "lucide-react";
import { gsap } from "gsap";
import { useMotion } from "../lib/motion";

type Moment = {
  who: "Your airline" | "Your passenger";
  title: string;
  text: string;
  dot: string;
  example: ReactNode;
};

const optionIcons = [<Plane key="flight" className="size-5" />, <Banknote key="refund" className="size-5" />, <BedDouble key="hotel" className="size-5" />];
const card = "rounded-2xl p-6 shadow-card sm:px-7";

const moments: Moment[] = [
  {
    who: "Your airline",
    title: "Skygrit picks up the cancellation",
    text: "No one has to spot it or start a list by hand.",
    dot: "border-error",
    example: (
      <div className={`${card} bg-white`}>
        <div className="grid text-label">
          <p aria-hidden data-a="before" className="col-start-1 row-start-1 flex items-center gap-2.5 opacity-0"><span className="size-3 rounded-full bg-success" /> On time</p>
          <p data-a="after" className="col-start-1 row-start-1 flex items-center gap-2.5"><span className="size-3 rounded-full bg-error" aria-hidden /> Cancelled</p>
        </div>
        <p className="mt-3 text-h3 text-navy">SG-402, Lagos to Abuja</p>
        <p data-a="then" className="mt-2 text-caption text-muted">Passengers are being told now</p>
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
        <p className="flex items-center gap-2.5 text-label text-blue-20"><MessageSquareText aria-hidden className="size-5" />SMS from your airline</p>
        <p className="mt-3 text-body text-white">
          {"Flight SG-402 to Abuja is cancelled. Choose what happens next.".split(" ").map((w, i) => <span key={i} data-a="word">{w} </span>)}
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
              data-a="option"
              className={`relative flex items-center gap-3 rounded-[10px] px-4 py-3.5 text-label inset-ring inset-ring-line ${i === 0 ? "text-navy" : "text-muted"}`}
            >
              {i === 0 && <span aria-hidden data-a="ring" className="absolute inset-0 rounded-[10px] inset-ring-2 inset-ring-blue" />}
              <span aria-hidden className="grid size-4.5 shrink-0 place-items-center rounded-full border-[1.5px] border-grey-30">
                {i === 0 && <span data-a="pick" className="size-4.5 shrink-0 rounded-full border-[5.5px] border-blue bg-white" />}
              </span>
              {option}
              <span aria-hidden className="ml-auto text-blue">{optionIcons[i]}</span>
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
          <span data-a="press" className="relative rounded-lg bg-blue py-3 text-white">
            Approve
            <span data-a="done" className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-lg bg-navy"><Check className="size-4.5" /> Approved</span>
          </span>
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
          <li key={step} data-a="tick" className="flex items-center gap-3 text-label">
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

/* What each example does when the plane reaches it. */
const acts: ((t: gsap.core.Timeline, find: gsap.utils.SelectorFunc) => void)[] = [
  (t, $) => {
    t.fromTo($("[data-a=before]"), { opacity: 1 }, { opacity: 0, y: -10, duration: 0.3 }, "+=0.5")
      .from($("[data-a=after]"), { opacity: 0, y: 10, duration: 0.3 }, "<0.1")
      .from($("[data-a=then]"), { opacity: 0, duration: 0.4 }, "+=0.25");
  },
  (t, $) => { t.from($("[data-a=word]"), { opacity: 0, duration: 0.15, stagger: 0.07 }, "-=0.2"); },
  (t, $) => {
    t.from($("[data-a=option]"), { opacity: 0, x: 24, stagger: 0.12, duration: 0.45 }, "-=0.35")
      .from($("[data-a=pick]"), { scale: 0, duration: 0.35, ease: "back.out(2.5)" }, "+=0.35")
      .from($("[data-a=ring]"), { opacity: 0, duration: 0.25 }, "<");
  },
  (t, $) => {
    t.to($("[data-a=press]"), { scale: 0.94, duration: 0.14 }, "+=0.6")
      .to($("[data-a=press]"), { scale: 1, duration: 0.3, ease: "back.out(3)" })
      .from($("[data-a=done]"), { opacity: 0, duration: 0.2 }, "<");
  },
  (t, $) => { t.from($("[data-a=tick]"), { opacity: 0, x: -14, stagger: 0.4, duration: 0.4 }, "-=0.2"); },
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
  const root = useMotion<HTMLElement>((el, wide) => {
    el.querySelectorAll<HTMLElement>("li[data-moment]").forEach((li, i) => {
      const $ = gsap.utils.selector(li);
      const fromLeft = moments[i].who === "Your airline";
      const t = gsap.timeline({ scrollTrigger: { trigger: li, start: wide ? "center 68%" : "top 70%", once: true } });
      t.from($("[data-dot]"), { scale: 0, duration: 0.5, ease: "back.out(2.5)" })
        .from($("[data-example]"), { opacity: 0, ...(wide ? { x: fromLeft ? -70 : 70 } : { y: 28 }) }, "<");
      acts[i](t, $);
    });
  });
  return (
    <section ref={root} id="how-it-works" className="section-y overflow-x-clip bg-mist">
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
                data-moment
                className="relative pb-12 pl-11 last:pb-0 lg:grid lg:grid-cols-[1fr_200px_1fr] lg:items-center lg:py-7 lg:pl-0 lg:last:pb-7"
              >
                <span
                  aria-hidden
                  className={`route-line absolute left-[9px] w-[2.5px] lg:left-1/2 lg:-translate-x-1/2 ${line}`}
                />
                <span
                  aria-hidden
                  data-dot
                  className={`absolute left-0 top-1 z-[11] size-5.5 rounded-full border-5 bg-white lg:left-[calc(50%-11px)] lg:top-[calc(50%-11px)] ${m.dot}`}
                />
                <div
                  className={`lg:row-start-1 ${
                    cardLeft ? "lg:col-start-3" : "lg:col-start-1 lg:text-right"
                  }`}
                >
                  <p className={`flex items-center gap-2 text-label text-blue ${cardLeft ? "" : "lg:justify-end"}`}>{cardLeft ? <Headset aria-hidden className="size-5" /> : <UserRound aria-hidden className="size-5" />}{m.who}</p>
                  <h3 className="mt-2 text-h2 text-navy">{m.title}</h3>
                  <p className="mt-2 text-body text-muted">{m.text}</p>
                </div>
                <div
                  data-example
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
