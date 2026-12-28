import { ANY_CABIN, ALL_CLIENTS, generalName } from "./clientRules";
import type { Client, Policy } from "../types";

const REGULAR = { unit: "Commercial", type: "Direct Sales", category: "Non-Corporate", fares: "Regular" };

/* The active policy for a flight type, cabin and client. The highest priority wins, then a policy made for the client,
   then one for its kind of client, then one for everyone. The server makes the final choice when a request is submitted. */
export function findPolicy(policies: Policy[], route: string, cabin: string, client?: Client, disruption?: string) {
  const names = [...(client ? [client.name, generalName(client)] : []), generalName(REGULAR), ALL_CLIENTS];
  return policies.filter((p) => p.status === "Active" && p.route === route && (p.cabin === cabin || p.cabin === ANY_CABIN) && names.includes(p.client) && (!p.disruption || p.disruption === disruption))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || names.indexOf(a.client) - names.indexOf(b.client) || Number(a.cabin === ANY_CABIN) - Number(b.cabin === ANY_CABIN))[0] as Policy | undefined;
}
