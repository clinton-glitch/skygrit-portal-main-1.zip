import { useState } from "react";
import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { PASSWORD_RULES } from "../lib/password";
import { Labeled } from "./ui";

export default function PasswordField({ label, value, onChange, auto }: { label: string; value: string; onChange: (v: string) => void; auto: string }) {
  const [show, setShow] = useState(false);
  return (
    <Labeled label={label} required>{(id) => (
      <span className="relative block">
        <input id={id} required type={show ? "text" : "password"} autoComplete={auto} value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full rounded-lg border border-[#d9dde1] px-4 pr-12 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" />
        <button type="button" aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`} onClick={() => setShow(!show)} className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-ink-2">{show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button>
      </span>)}
    </Labeled>
  );
}

export const PasswordRules = ({ value }: { value: string }) => (
  <ul className="mt-3 space-y-1.5 text-[13px]">{PASSWORD_RULES.map(([text, ok]) => { const met = ok(value); return <li key={text} className={`flex items-center gap-2 ${met ? "text-[#0f7a37]" : "text-muted"}`}>{met ? <Check className="size-4" aria-hidden /> : <Circle className="size-4 p-0.5" aria-hidden />}{text}{met && <span className="sr-only"> (done)</span>}</li>; })}</ul>
);
