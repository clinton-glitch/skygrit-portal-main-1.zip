import { naira } from "./format";
import type { RequestDetail } from "../types";

/* Finds a value in the request's sections. "New" looks in the replacement flight. */
function pick(r: RequestDetail, label: string, side?: 0 | 1) {
  const fields = r.sections.flatMap((s) => (side === undefined ? s.fields ?? [] : s.compare?.[side]?.fields ?? []));
  return fields.find((f) => f.label === label)?.value ?? "-";
}
type Col = [head: string, value: (r: RequestDetail) => string];
const amount: Col = ["Amount", (r) => (r.amount ? naira(r.amount) : "-")];

/* Each kind of request keeps different details, so each tab has its own columns. */
export const TYPE_COLUMNS: Record<string, Col[]> = {
  Cancellation: [["Reason", (r) => pick(r, "Reason")], ["Ticket Class", (r) => pick(r, "Ticket Class")], ["Route", (r) => pick(r, "Route")], amount, ["Refund Value", (r) => (r.refundValue ? naira(r.refundValue) : "-")]],
  Accommodation: [["Hotel", (r) => pick(r, "Hotel Name")], ["Check-in", (r) => pick(r, "Check-in Date")], ["Nights", (r) => pick(r, "Number of Nights")], ["Meal Voucher", (r) => pick(r, "Meal Voucher Amount")], ["Transfer", (r) => pick(r, "Airport Transfer")], ["Hotel Cost", amount[1]]],
  Rebooking: [["Current Flight", (r) => pick(r, "Flight Number", 0)], ["New Flight", (r) => pick(r, "Flight Number", 1)], ["New Date", (r) => pick(r, "Departure Date", 1)], ["Reason", (r) => pick(r, "Rebooking Reason")], ["Rebooking Fee", (r) => pick(r, "Rebooking Fee")], ["Payment", (r) => pick(r, "Payment Status")]],
  Reprotection: [["Original Flight", (r) => pick(r, "Flight Number", 0)], ["New Airline", (r) => pick(r, "New Airline", 1)], ["New Flight", (r) => pick(r, "New Flight Number", 1)], ["Cabin Change", (r) => pick(r, "Cabin Change Type")], ["Fare Difference", (r) => pick(r, "Fare Difference")]],
  Compensation: [["Claim ID", (r) => pick(r, "Claim Reference ID")], ["Reason", (r) => pick(r, "Compensation Reason")], ["Paid As", (r) => pick(r, "Compensation Type")], ["Value", (r) => pick(r, "Compensation Value/Amount")], ["Due In", (r) => pick(r, "Compensation SLA/TAT")]],
};
