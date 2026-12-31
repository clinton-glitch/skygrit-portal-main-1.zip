/* The first whole number in what was typed or pasted. Letters, signs and decimals never get in, so 12.5 is 12, not 125. */
const wholeNumber = (text: string) => text.match(/\d+/)?.[0].slice(0, 4).replace(/^0+(?=\d)/, "") ?? "";

/* A box for a number of hours. */
export default function Hours({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <input inputMode="numeric" aria-label={label} placeholder="0" value={value} onChange={(e) => onChange(wholeNumber(e.target.value))} className="h-9 w-full min-w-20 rounded-md border border-[#d9dde1] bg-white px-2.5 focus:border-brand focus:outline-none" />
  );
}
