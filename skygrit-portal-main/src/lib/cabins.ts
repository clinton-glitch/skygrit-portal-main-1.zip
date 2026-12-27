import type { Policy } from "../types";
import { checkRate } from "./rate";

/* Lowest cabin first. */
const CABINS = ["Economy", "Business Class", "First Class"];
export const above = (cabin: string) => CABINS.slice(CABINS.indexOf(cabin) + 1);
export const below = (cabin: string) => CABINS.slice(0, Math.max(0, CABINS.indexOf(cabin))).reverse();

/* A policy covers one cabin, so its upgrades and downgrades always start from that cabin. */
const RATES: Record<string, Pick<Policy["reprotection"], "upgrades" | "downgrades">> = {
  Economy: { upgrades: [{ to: "Business Class", partner: "ValueJet", rate: "50%" }, { to: "First Class", partner: "Ibom Air", rate: "60%" }], downgrades: [] },
  "Business Class": { upgrades: [{ to: "First Class", partner: "Air Peace", rate: "40%" }], downgrades: [{ to: "Economy", rate: "18%" }] },
  "First Class": { upgrades: [], downgrades: [{ to: "Business Class", rate: "15%" }, { to: "Economy", rate: "20%" }] },
};
export const startingCabinRates = (cabin: string) => structuredClone(RATES[cabin] ?? { upgrades: [], downgrades: [] });

/* Checks the cabin changes before a policy is saved. */
export function checkCabins(r: Policy["reprotection"], cabin: string): Pick<Policy["reprotection"], "upgrades" | "downgrades"> {
  const seen = new Set<string>();
  const upgrades = r.upgrades.map((x) => {
    if (!x.to || !x.partner) throw new Error("Upgrades: please choose the cabin and airline for every row, or remove the empty one.");
    const name = `${cabin} to ${x.to} with ${x.partner}`;
    if (seen.has(name)) throw new Error(`Upgrades: "${name}" is listed twice. Please change or remove one.`);
    seen.add(name);
    return { ...x, rate: checkRate(x.rate, `Upgrades, ${name}`) };
  });
  return { upgrades, downgrades: r.downgrades.map((x) => ({ ...x, rate: checkRate(x.rate, `Downgrades, ${cabin} to ${x.to}`) })) };
}
