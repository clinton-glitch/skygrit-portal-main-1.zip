import { CalendarDays, MessageCircle } from "lucide-react";
import ButtonLink from "../components/ButtonLink";
import { site } from "../config";
import { gsap } from "gsap";
import { useMotion } from "../lib/motion";

// The two shapes come from the Skygrit logo.
function Shapes({ className }: { className: string }) {
  return (
    <svg aria-hidden data-shapes viewBox="0 0 490 526" className={`absolute overflow-visible w-[clamp(180px,22vw,490px)] ${className}`}>
      <g><path
        transform="translate(0 253)"
        fill="var(--color-teal)"
        d="M316.18 232.76 264.36 2.11C263.88.02 261.28-.72 259.77.82L.8 267.47c-2.29 2.36.81 6.01 3.49 4.1 60.17-42.74 198.54-121.47 307.61-36.08 1.98 1.56 4.83-.27 4.28-2.73Z"
      /></g>
      <g><path
        transform="translate(173 0)"
        fill="var(--color-blue-60)"
        d="M.07 39.35 51.89 269.99c.47 2.1 3.08 2.83 4.59 1.29L315.45 4.64c2.29-2.36-.81-6.01-3.49-4.11C251.78 43.27 113.41 122 4.35 36.61 2.36 35.06-.48 36.88.07 39.35Z"
      /></g>
    </svg>
  );
}

export default function CallToAction() {
  /* The two halves of the Skygrit mark fly in from the edges as the section arrives. */
  const root = useMotion<HTMLElement>((el) => {
    const scrollTrigger = { trigger: el, start: "top bottom", end: "center center", scrub: 0.8 };
    gsap.utils.toArray<SVGElement>("[data-shapes]").forEach((s, i) => {
      const side = i ? 1 : -1;
      const [teal, blue] = s.querySelectorAll("g");
      gsap.from(teal, { x: side * 420, y: 420, rotation: side * 50, transformOrigin: "50% 50%", ease: "none", scrollTrigger });
      gsap.from(blue, { x: side * 520, y: -360, rotation: side * -50, transformOrigin: "50% 50%", ease: "none", scrollTrigger });
    });
  });
  return (
    <section ref={root} className="relative overflow-hidden bg-blue py-24 text-center lg:py-[170px]">
      <Shapes className="-left-[8%] top-[12%] max-md:hidden" />
      <Shapes className="-right-[8%] top-[12%] max-md:hidden" />
      <div className="wrap relative">
        <h2 className="text-display text-white">
          Be ready before the <br className="hidden sm:block" />
          next cancellation
        </h2>
        <p className="mt-6 text-lead text-blue-10">
          See Skygrit working with your own routes and rules.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row sm:gap-4">
          <ButtonLink href={site.demoUrl}><CalendarDays aria-hidden className="size-5" />Request a demo</ButtonLink>
          <ButtonLink href={site.whatsappUrl} look="secondary" newTab><MessageCircle aria-hidden className="size-5" />Talk to our team</ButtonLink>
        </div>
      </div>
    </section>
  );
}
