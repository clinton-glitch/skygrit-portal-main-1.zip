import { MessageCircle, PhoneCall } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { mark } from "../assets/logo";
import { site } from "../config";
import Action from "./Action";

/* The curve of the June J, repeated outwards. Each ring starts where the one before it ends. */
const RINGS = [
  { scale: 1, tone: "#c5a1fd" },
  { scale: 2.2, tone: "#b286fc" },
  { scale: 4.84, tone: "#955df1" },
];

function Rings() {
  return (
    <svg aria-hidden viewBox="-1600 0 3200 1600" className="rings pointer-events-none absolute left-[78%] top-0 w-[1500px] max-w-none -translate-x-1/2 sm:left-[72%] lg:w-[max(2000px,145vw)]">
      {RINGS.map((r, i) => (
        <g key={r.scale} transform={`scale(${r.scale}) translate(-470 -587)`} fill={r.tone}>
          {mark.blocks.map((d, n) => <path key={n} d={d} style={{ transitionDelay: `${i * 0.16 + n * 0.07}s` }} />)}
        </g>
      ))}
    </svg>
  );
}

export default function Closing({ title, text }: { title: string; text: string }) {
  const box = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); watch.disconnect(); } }, { threshold: 0.25 });
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <section ref={box} className={`relative overflow-hidden bg-violet py-24 lg:py-36 ${seen ? "seen" : ""}`}>
      <Rings />
      <div className="wrap relative flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
        <div><h2 className="max-w-[16ch] text-display">{title}</h2><p className="mt-6 max-w-[46ch] text-lead">{text}</p></div>
        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0"><Action to={site.callUrl} look="dark"><PhoneCall aria-hidden className="size-5" />Book a free discovery call</Action><Action to={site.whatsappUrl} look="light"><MessageCircle aria-hidden className="size-5" />Message us</Action></div>
      </div>
    </section>
  );
}
