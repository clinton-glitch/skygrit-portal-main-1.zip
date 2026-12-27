import { useEffect, useRef, useState } from "react";
import Flaps from "../components/Flaps";
import { calm } from "../lib/motion";

const others = [
  ["08:45", "SG-118", "ACCRA", "ACC"],
  ["09:10", "SG-231", "KIGALI", "KGL"],
  ["09:25", "SG-517", "ENUGU", "ENU"],
];

/* What happens to SG-402, step by step. */
const steps = [
  { time: "08:30", flight: "SG-402", status: "ON TIME", tone: "text-white", note: "Four flights this morning, all on time." },
  { time: "08:30", flight: "SG-402", status: "CANCELLED", tone: "text-[#ff8093]", note: "SG-402 to Abuja is cancelled. Skygrit picks it up." },
  { time: "08:30", flight: "SG-402", status: "ALERT SENT", tone: "text-[#ffc861]", note: "Every passenger is told, with a link to choose what happens next." },
  { time: "10:00", flight: "SG-405", status: "REBOOKED", tone: "text-[#5fdccd]", note: "They accept a new flight: SG-405, tomorrow at 10:00." },
];
const LAST = steps.length - 1;

/* How long the board rests on the last step before it runs again, in minutes. */
const REPEAT_MINUTES = 2;

type RowProps = { time: string; flight: string; city: string; code: string; status: string; tone?: string };
function Row({ time, flight, city, code, status, tone }: RowProps) {
  return (
    <tr>
      <td className="max-sm:hidden"><Flaps text={time} size={5} /></td>
      <td><Flaps text={flight} size={6} /></td>
      <td>
        <span className="lg:hidden"><Flaps text={code} size={3} /></span>
        <span className="max-lg:hidden"><Flaps text={city} size={6} /></span>
      </td>
      <td><Flaps text={status} size={10} tone={tone} /></td>
    </tr>
  );
}

export default function Board() {
  /* People who ask for less motion see the finished board, standing still. */
  const [step, setStep] = useState(() => (calm() ? LAST : 0));
  const [seen, setSeen] = useState(false);
  const board = useRef<HTMLDivElement>(null);

  /* It only runs while someone can see it, and starts again when they come back to it. */
  useEffect(() => {
    if (!board.current || calm()) return;
    let visible = false;
    const watch = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.5) {
        setSeen(true);
        if (!visible) setStep((s) => (s === LAST ? 0 : s));
        visible = true;
      }
      else if (!e.isIntersecting) { setSeen(false); visible = false; }
    }, { threshold: [0, 0.5] });
    watch.observe(board.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    const wait = step === LAST ? REPEAT_MINUTES * 60_000 : step === 0 ? 1200 : 2300;
    const t = setTimeout(() => setStep(step === LAST ? 0 : step + 1), wait);
    return () => clearTimeout(t);
  }, [seen, step]);

  const now = steps[step];
  return (
    <section id="see-it" className="bg-navy pb-[clamp(5rem,8vw,9.375rem)] pt-16 lg:pt-24">
      <div className="wrap">
        <h2 className="text-h1 text-white">A flight is cancelled. Watch what happens.</h2>
        <p className="mt-4 text-lead text-blue-10">An example morning in Lagos, with Skygrit switched on.</p>

        <div ref={board} className="board mt-10 rounded-[20px] bg-blue-90 p-3 pt-4 sm:p-8 lg:mt-14 lg:p-11">
          <table className="w-full text-left">
            <caption className="sr-only">Example departures from Lagos</caption>
            <thead>
              <tr className="text-caption text-blue-20">
                <th scope="col" className="max-sm:hidden">Time</th>
                <th scope="col">Flight</th>
                <th scope="col">To</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              <Row time={now.time} flight={now.flight} city="ABUJA" code="ABV" status={now.status} tone={now.tone} />
              {others.map(([time, flight, city, code]) => (
                <Row key={flight} time={time} flight={flight} city={city} code={code} status="ON TIME" />
              ))}
            </tbody>
          </table>
          <div className="mt-6 border-t border-blue-70 pt-6 lg:mt-9 lg:pt-8">
            <div className="flex gap-2" aria-hidden>
              {steps.map((s, i) => (
                <span key={s.status} className="h-1 flex-1 overflow-hidden rounded-full bg-blue-70">
                  <span className={`block h-full origin-left bg-blue-30 transition-transform duration-500 ${i <= step ? "" : "scale-x-0"}`} />
                </span>
              ))}
            </div>
            <p className="mt-5 min-h-[3.2em] text-lead text-white sm:min-h-[1.6em]">{now.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
