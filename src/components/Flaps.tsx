import { useEffect, useRef } from "react";
import { calm } from "../lib/motion";

const LETTERS = "ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789";

/* A row of split-flap letters, like an airport departures board. New text flips into place, left to right. */
export default function Flaps({ text, size, tone = "text-white" }: { text: string; size: number; tone?: string }) {
  const row = useRef<HTMLSpanElement>(null);
  const shown = useRef(text.padEnd(size));

  useEffect(() => {
    const cells = [...(row.current?.children ?? [])] as HTMLElement[];
    const next = text.padEnd(size);
    const timers: number[] = [];
    cells.forEach((cell, i) => {
      if (shown.current[i] === next[i]) return;
      const put = (letter: string) => {
        cell.textContent = letter;
        cell.animate([{ transform: "rotateX(-85deg)", filter: "brightness(.5)" }, { transform: "none", filter: "none" }], { duration: 70 });
      };
      if (calm()) { cell.textContent = next[i]; return; }
      const flips = 4 + (i % 3);
      for (let n = 0; n <= flips; n++)
        timers.push(window.setTimeout(() => put(n === flips ? next[i] : LETTERS[(i * 7 + n * 11) % LETTERS.length]), i * 35 + n * 75));
    });
    shown.current = next;
    return () => { timers.forEach(clearTimeout); cells.forEach((c, i) => { c.textContent = next[i]; }); };
  }, [text, size]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={row} aria-hidden className={`flaps ${tone}`}>
        {/* The letters are changed by the effect above, so React only draws the first ones. */}
        {Array.from({ length: size }, (_, i) => <FlapCell key={i} letter={text[i] ?? " "} />)}
      </span>
    </>
  );
}

function FlapCell({ letter }: { letter: string }) {
  const first = useRef<HTMLSpanElement>(null);
  const start = useRef(letter);
  useEffect(() => { if (first.current && !first.current.textContent) first.current.textContent = start.current; }, []);
  return <span ref={first} className="flap" />;
}
