import { gsap } from "gsap";
import { useMotion } from "../lib/motion";

const goals = [
  ["80%", "of cancellations resolved without help from staff"],
  ["30%", "less paid out in refunds, through smarter rebooking"],
  ["+25", "points on customer satisfaction and loyalty scores"],
];

export default function Results() {
  const root = useMotion<HTMLElement>((el) => {
    const t = gsap.timeline({ scrollTrigger: { trigger: el.querySelector("ul"), start: "top 80%", once: true } });
    el.querySelectorAll<HTMLElement>("li").forEach((li, i) => {
      const number = li.querySelector<HTMLElement>("[data-count]")!;
      const [, before, end, after] = goals[i][0].match(/(\D*)(\d+)(\D*)/)!;
      const count = { n: 0 };
      const show = () => { number.textContent = before + Math.round(count.n) + after; };
      show();
      t.from(li.querySelector("[data-rule]"), { scaleX: 0, duration: 1.1, ease: "power2.inOut" }, i * 0.2)
        .to(count, { n: Number(end), duration: 1.4, ease: "power2.out", onUpdate: show }, "<");
    });
  });
  return (
    <section ref={root} id="results" className="bg-white pb-20 lg:pb-[150px]">
      <div className="wrap">
        <h2 className="text-h1 text-navy">What we aim for in your first 90 days</h2>
        <ul className="mt-10 grid gap-10 md:grid-cols-3 lg:mt-14">
          {goals.map(([number, text]) => (
            <li key={number} className="relative pt-7">
              <span aria-hidden data-rule className="absolute inset-x-0 top-0 h-[3px] origin-left bg-blue" />
              <span className="sr-only">{number}</span>
              <p aria-hidden data-count className="font-heading text-[clamp(4.5rem,5.4vw,6.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-blue">
                {number}
              </p>
              <p className="mt-2 max-w-[24ch] text-lead">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
