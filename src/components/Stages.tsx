import { useEffect, useRef, useState } from "react";
import { site } from "../config";
import { stages } from "../content";
import IconTile from "./IconTile";

const tile = ["bg-plum text-white", "bg-plum text-white", "bg-white text-deep"];
const look = ["bg-lilac lg:min-h-[330px]", "bg-violet lg:min-h-[430px]", "bg-deep text-white lg:min-h-[530px]"];

/* Three steps, each taller than the last: start small and grow on the same base. */
export default function Stages() {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); watch.disconnect(); } }, { threshold: 0.15 });
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={`steps grid items-end gap-3 overflow-hidden lg:grid-cols-3 lg:gap-4 ${seen ? "seen" : ""}`}>
      {stages.map((s, i) => (
        <article key={s.name} className={`step flex flex-col justify-between gap-8 rounded-2xl p-7 lg:rounded-b-none lg:p-9 ${look[i]}`} style={{ transitionDelay: `${i * 0.12}s` }}>
          <div><IconTile icon={s.icon} className={tile[i]} /><h3 className="mt-6 text-h2">{s.name}</h3><p className="mt-3 max-w-[38ch] text-body">{s.text}</p></div>
          <a href={`mailto:${site.partnerships}?subject=${encodeURIComponent(s.subject)}`} className="w-fit py-2 font-semibold underline decoration-2 underline-offset-[6px] hover:decoration-4">{s.action}</a>
        </article>
      ))}
    </div>
  );
}
