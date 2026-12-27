import { brand } from "../lib/brand";
import { PARTNERS } from "./partners";

/* What staff record once a request has been carried out. The passenger sees these, except fields marked staffOnly. */
export interface ArrangeField { key: string; label: string; type?: "date" | "datetime-local" | "money" | "number"; options?: string[]; optional?: boolean; staffOnly?: boolean; onlyFor?: [key: string, value: string]; hint?: string; max?: number }

const flight = (airlines: string[]): ArrangeField[] => [
  { key: "airline", label: "Airline", options: airlines }, { key: "flight", label: "Flight Number", max: 8 },
  { key: "from", label: "From", hint: "3-letter airport code", max: 3 }, { key: "to", label: "To", hint: "3-letter airport code", max: 3 },
  { key: "departs", label: "Departs", type: "datetime-local" }, { key: "arrives", label: "Arrives", type: "datetime-local" },
  { key: "cabin", label: "Cabin", options: ["Economy", "Premium Economy", "Business", "First"] }, { key: "seat", label: "Seat", optional: true, max: 4 },
];
const payment: ArrangeField[] = [
  { key: "method", label: "Payment Method", options: ["Bank transfer", "Original card", "Travel voucher"] },
  { key: "reference", label: "Payment Reference", max: 60 },
];
export const ARRANGE: Record<string, ArrangeField[]> = {
  Cancellation: payment,
  Refund: payment,
  Rebooking: flight([brand.name]),
  Reprotection: flight([brand.name, ...PARTNERS]),
  Accommodation: [
    { key: "hotel", label: "Hotel Name", max: 120 }, { key: "address", label: "Hotel Address", optional: true, max: 200 },
    { key: "checkIn", label: "Check-in", type: "date" }, { key: "checkOut", label: "Check-out", type: "date" },
    { key: "rooms", label: "Rooms", type: "number" }, { key: "roomType", label: "Room Type", options: ["Single", "Double", "Family", "Suite"] },
    { key: "meals", label: "Meals", options: ["None", "Breakfast", "Dinner", "Breakfast and dinner", "All meals"] }, { key: "transfer", label: "Airport Transfer", options: ["Yes", "No"] },
    { key: "cost", label: "Cost to the Airline (₦)", type: "money", optional: true, staffOnly: true, hint: "Only staff can see this" },
  ],
  Compensation: [
    { key: "kind", label: "Compensation Type", options: ["Travel voucher", "Cash", "Miles", "Cabin upgrade", "Free ticket"] },
    { key: "value", label: "Value", max: 40, hint: "For example ₦50,000 or 40,000 miles" },
    { key: "voucher", label: "Voucher Code", onlyFor: ["kind", "Travel voucher"], max: 40 }, { key: "expiry", label: "Voucher Expiry", type: "date", onlyFor: ["kind", "Travel voucher"] },
  ],
};
export const HANDLERS: Record<string, string> = { Cancellation: "Payment provider", Refund: "Payment provider", Rebooking: "Airline system", Reprotection: "Airline system", Accommodation: "Hotel provider", Compensation: "Payment provider" };
export const HANDLER_LIST = ["Payment provider", "Airline system", "Hotel provider", "Our own team"];

export type Arranged = Record<string, string>;
export const fieldsFor = (type: string, f: Arranged) => (ARRANGE[type] ?? []).filter((x) => !x.onlyFor || f[x.onlyFor[0]] === x.onlyFor[1]);

/* Checks what was entered and keeps only the fields that apply. */
export function checkArranged(type: string, f: Arranged): Arranged {
  const out: Arranged = {};
  for (const x of fieldsFor(type, f)) {
    const v = (f[x.key] ?? "").trim();
    if (!v && !x.optional) throw new Error(`Please fill in ${x.label}.`);
    if (v && x.hint === "3-letter airport code" && !/^[A-Za-z]{3}$/.test(v)) throw new Error(`${x.label} must be a 3-letter airport code, such as KGL.`);
    if (v) out[x.key] = ["from", "to", "flight", "seat"].includes(x.key) ? v.toUpperCase() : v;
  }
  if (out.from && out.from === out.to) throw new Error("From and To can't be the same airport.");
  if (out.arrives && out.arrives <= out.departs) throw new Error("The flight must arrive after it departs.");
  if (out.checkOut && out.checkOut <= out.checkIn) throw new Error("Check-out must be after check-in.");
  return out;
}

const day = (v: string) => new Date(`${v}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const showArranged = (x: ArrangeField, v: string) =>
  x.type === "date" ? day(v) : x.type === "datetime-local" ? `${day(v.slice(0, 10))}, ${v.slice(11, 16)}` : x.type === "money" ? `₦${Number(v).toLocaleString("en-US")}` : v;
