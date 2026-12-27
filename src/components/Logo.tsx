import { mark, wordmark } from "../assets/logo";

const Fade = ({ id }: { id: string }) => <linearGradient id={id}><stop stopColor="#8B57FB" /><stop offset="1" stopColor="#C58AF9" /></linearGradient>;

export const Logo = ({ className }: { className?: string }) => (
  <svg viewBox="54 48 916 290" className={className} role="img" aria-label="June"><defs><Fade id="june-word" /></defs><path fill="url(#june-word)" d={wordmark.arm} /><path fill="#fff" fillRule="evenodd" d={wordmark.rest} /></svg>
);

/* Where each block flies in from, in the order they sit on the curve. */
const FROM = ["260px, -40px", "220px, 200px", "-40px, 280px", "-280px, 140px"];
/* How far a chosen block moves out of the curve. */
const OUT = ["26px, 12px", "22px, 26px", "-4px, 32px", "-26px, 20px"];

export function Mark({ active, onPick, build, className }: { active?: number; onPick?: (i: number) => void; build?: boolean; className?: string }) {
  return (
    <svg viewBox="180 96 660 860" className={className} aria-hidden>
      <defs><Fade id="june-mark" /></defs>
      <path className={build ? "build-arm" : ""} fill="url(#june-mark)" d={mark.arm} />
      {mark.blocks.map((d, i) => (
        <g key={i} className={build ? "build-block" : ""} style={{ "--from": FROM[i], animationDelay: `${0.45 + i * 0.16}s` } as React.CSSProperties}>
          <path d={d} onClick={onPick && (() => onPick(i))} className={`mark-block ${onPick ? "cursor-pointer" : ""}`} fill={active === i ? "var(--color-violet)" : "#fff"} style={{ transform: active === i ? `translate(${OUT[i]})` : undefined }} />
        </g>
      ))}
    </svg>
  );
}
