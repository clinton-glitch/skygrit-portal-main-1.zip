import { generalName } from "./clientRules";
import type { Client, Policy } from "../types";

/* What kind of client this is, for example "Commercial, Indirect Sales, Corporate". */
export const clientSegment = (c: Client) => [c.unit, c.type, c.category, ...(c.fares && c.fares !== "-" ? [c.fares] : [])].join(", ");

const REGULAR = { unit: "Commercial", type: "Direct Sales", category: "Non-Corporate", fares: "Regular" };
const cabinKey = (cabin: string) => cabin.replace(/ class$/i, "").toLowerCase();

/* The active policy for a flight type, cabin and client. A policy made for the client wins, then one for its kind of client,
   then the regular policy that covers everyone else. The server makes the final choice when a request is submitted. */
export function findPolicy(policies: Policy[], route: string, cabin: string, client?: Client) {
  const fits = policies.filter((p) => p.status === "Active" && p.route === route && cabinKey(p.cabin) === cabinKey(cabin));
  const names = [...(client ? [client.name, generalName(client)] : []), generalName(REGULAR)];
  return names.map((n) => fits.find((p) => p.client === n)).find(Boolean);
}
