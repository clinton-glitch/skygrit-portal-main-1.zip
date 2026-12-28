import type { ListItem, Policy } from "../types";
import { checkRate } from "./rate";

/* The order in Settings, Lists, Cabin Types decides which cabin is higher. Both return the cabins that can be chosen now. */
const level = (cabins: ListItem[], cabin: string) => cabins.find((c) => c.label === cabin)?.order;
export function above(cabins: ListItem[], cabin: string) {
  const at = level(cabins, cabin);
  return at === undefined ? [] : cabins.filter((c) => c.active && c.order > at).map((c) => c.label);
}
export function below(cabins: ListItem[], cabin: string) {
  const at = level(cabins, cabin);
  return at === undefined ? [] : cabins.filter((c) => c.active && c.order < at).map((c) => c.label).reverse();
}

/* Sample rates for the sample policies. A new policy starts with none, so staff set their own. */
const RATES: Record<string, Pick<Policy["reprotection"], "upgrades" | "downgrades">> = {
  Economy: { upgrades: [{ to: "Business", partner: "ValueJet", rate: "50%" }, { to: "First", partner: "Ibom Air", rate: "60%" }], downgrades: [] },
  Business: { upgrades: [{ to: "First", partner: "Air Peace", rate: "40%" }], downgrades: [{ to: "Economy", rate: "18%" }] },
  First: { upgrades: [], downgrades: [{ to: "Business", rate: "15%" }, { to: "Economy", rate: "20%" }] },
};
export const startingCabinRates = (cabin: string) => structuredClone(RATES[cabin] ?? { upgrades: [], downgrades: [] });

/* The policies that a new cabin order would turn upside down: an upgrade that would become a downgrade, or the other way round. */
export const upsideDown = (policies: Policy[], cabins: ListItem[]) => policies.filter((p) => {
  const from = level(cabins, p.cabin) ?? 0, to = (cabin: string) => level(cabins, cabin);
  return p.reprotection.upgrades.some((x) => (to(x.to) ?? Infinity) <= from) || p.reprotection.downgrades.some((x) => (to(x.to) ?? 0) >= from);
});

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
  const downgrades = r.downgrades.map((x) => {
    if (!x.to) throw new Error("Downgrades: please choose the cabin for every row, or remove the empty one.");
    if (r.downgrades.filter((y) => y.to === x.to).length > 1) throw new Error(`Downgrades: "${cabin} to ${x.to}" is listed twice. Please change or remove one.`);
    return { ...x, rate: checkRate(x.rate, `Downgrades, ${cabin} to ${x.to}`) };
  });
  return { upgrades, downgrades };
}
