/* Naming and starting options for clients and policies, taken from the product sheet
   (Redesign, Client Mgt flow and Policy Mgt flow tabs). */

export const RESOLUTIONS = ["Refund", "Rebooking", "Reprotection", "Compensation", "Accommodation"];
export const ROUTES = ["Domestic", "International", "Regional"];

const PREFIX = "General_";
/* A general client stands for everyone of one kind, for example all direct sales corporate clients. */
export const isGeneral = (name: string) => name.startsWith(PREFIX);
const lower = (category: string) => category.replace("Non-Corporate", "Non-corporate");
export const generalName = (c: { unit: string; type: string; category: string; fares: string }) =>
  [`${PREFIX}${c.unit}`, c.type, lower(c.category), ...(c.category === "Non-Corporate" ? [c.fares] : [])].join("_");

export const policyName = (route: string, cabin: string, client: string) => [route, cabin, client].join("_");

/* What each kind of client starts with. Staff can change it for any client. */
export function startingOptions(type: string, category: string) {
  if (type === "Direct Sales" && category === "Corporate") return ["Rebooking", "Reprotection", "Accommodation"];
  return ["Refund", "Rebooking", "Reprotection"];
}
