import { useRef } from "react";
import { SYMBOL, flat, isFlat, rateNumber, rateText } from "../lib/rate";

/* A number with a switch beside it: a percentage, or a flat amount. */
export default function Rate({ label, value, onChange, className = "" }: { label: string; value: string; onChange: (v: string) => void; className?: string }) {
  const amount = isFlat(value);
  const input = useRef<HTMLInputElement>(null);
  const other = useRef(""); // what was here before the switch, so switching back brings it back
  const swap = (toAmount: boolean) => {
    const before = other.current;
    other.current = value;
    onChange(before || (toAmount ? SYMBOL : "%"));
    input.current?.focus();
  };
  const type = (text: string) => {
    /* Typing the sign works too. */
    const next = text.includes("%") ? false : text.includes(SYMBOL) ? true : amount;
    onChange(next ? SYMBOL + rateText(text) : `${rateText(text)}%`);
  };
  return (
    <span className={`flex h-9 w-full min-w-28 overflow-hidden rounded-md border border-[#d9dde1] bg-white focus-within:border-brand ${className}`}>
      <input ref={input} inputMode="decimal" aria-label={label} placeholder="0" value={rateText(value)} onChange={(e) => type(e.target.value)} onBlur={() => { const n = rateNumber(value); if (amount && Number.isFinite(n)) onChange(flat(n)); }} className="w-full min-w-0 flex-1 bg-transparent px-2.5 focus:outline-none" />
      <select aria-label={`${label}, percentage or flat amount`} value={amount ? "amount" : "percent"} onChange={(e) => swap(e.target.value === "amount")} className="w-11 shrink-0 cursor-pointer border-l border-[#d9dde1] bg-field pl-1.5 font-medium text-ink-2 focus:bg-brand-soft focus:outline-none">
        <option value="percent">%</option>
        <option value="amount">{SYMBOL}</option>
      </select>
    </span>
  );
}
