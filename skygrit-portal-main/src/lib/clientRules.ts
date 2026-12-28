/* Naming and starting options for clients and policies, taken from the product sheet
   (Redesign, Client Mgt flow and Policy Mgt flow tabs). */

export const RESOLUTIONS = ["Refund", "Rebooking", "Reprotection", "Compensation", "Accommodation"];
export const ROUTES = ["Domestic", "International", "Regional"];

/* A policy with no client covers everyone, with or without a client. Older policies on the server can also have no cabin; new ones always have one. */
export const GENERAL = "General", ANY_CABIN = "Any cabin";
/* One server policy holds all three flight types, so its ID in the portal ends with "~" and the flight type. This is the part staff see. */
export const policyRef = (id: string) => id.split("~")[0];
const PREFIX = "General_";
/* A general client stands for everyone of one kind, for example all direct sales corporate clients. */
export const isGeneral = (name: string) => name.startsWith(PREFIX);
/* Who a policy is for: one named client, one kind of client (a General client), or all clients. */
export const clientScope = (name: string) => (name === GENERAL ? "all" : isGeneral(name) ? "kind" : "one");
const lower = (category: string) => category.replace("Non-Corporate", "Non-corporate");
export const generalName = (c: { unit: string; type: string; category: string; fares: string }) =>
  [`${PREFIX}${c.unit}`, c.type, lower(c.category), ...(c.category === "Non-Corporate" ? [c.fares] : [])].join("_");

/* One policy on the server covers every flight type, so its stored name leaves the route out. */
export const storedName = (cabin: string, client: string) => [cabin, client].join("_");
export const policyName = (route: string, cabin: string, client: string) => [route, cabin, client].join("_");

/* What each kind of client starts with. Staff can change it for any client. */
export function startingOptions(type: string, category: string) {
  if (type === "Direct Sales" && category === "Corporate") return ["Rebooking", "Reprotection", "Accommodation"];
  return ["Refund", "Rebooking", "Reprotection"];
}
