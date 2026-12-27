import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
gsap.defaults({ ease: "power3.out", duration: 0.7 });
document.fonts?.ready.then(() => ScrollTrigger.refresh());

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Setup = (root: HTMLElement, wide: boolean) => void;

/* Runs a section's animations. People who ask for less motion get the finished page, with nothing moving. */
export function useMotion<T extends HTMLElement>(setup: Setup) {
  const ref = useRef<T>(null);
  const run = useRef(setup);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(ref);
    mm.add(
      { move: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 1024px)" },
      (c) => { if (c.conditions?.move && ref.current) run.current(ref.current, !!c.conditions.wide); },
    );
    return () => mm.revert();
  }, []);
  return ref;
}
