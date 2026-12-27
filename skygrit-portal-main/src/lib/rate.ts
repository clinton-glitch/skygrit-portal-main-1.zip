/* A rate is either a share of the charge ("80%") or a flat amount ("₦5,000"). */
export const SYMBOL = "₦";
export const isFlat = (rate: string) => rate.startsWith(SYMBOL);
export const rateText = (rate: string) => rate.replace(/[^\d.,]/g, "");
export const rateNumber = (rate: string) => (rateText(rate) ? Number(rateText(rate).replaceAll(",", "")) : NaN);
export const flat = (n: number) => `${SYMBOL}${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/* Checks a rate before it is saved and writes it the same way every time. */
export function checkRate(rate: string, where: string) {
  const n = rateNumber(rate);
  if (!Number.isFinite(n)) throw new Error(`${where}: please enter a percentage or an amount.`);
  if (isFlat(rate)) return flat(n);
  if (n > 100) throw new Error(`${where}: a percentage can't be more than 100%. For a flat amount, switch it to ${SYMBOL}.`);
  return `${n}%`;
}
