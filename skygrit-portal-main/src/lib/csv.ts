import { ROUTES } from "./clientRules";
import type { Client, ListItem, Passenger } from "../types";

export const DISRUPTIONS: Record<string, string> = { CANCELLATION: "Cancellation", DELAY: "Delay", SCHEDULE_CHANGE: "Schedule Change", MISSED_CONNECTION: "Missed Connection", DENIED_BOARDING: "Denied Boarding" };
const NEEDED = ["pnr", "first_name", "last_name", "flight_number", "departure_airport", "arrival_airport", "scheduled_departure", "disruption_type"];
export const COLUMNS = [...NEEDED, "ticket_number", "email", "phone", "cabin_type", "ticket_class", "route_type", "client_id"];
export const EXAMPLE = ["ABC123", "Jane", "Example", "WB554", "NBO", "KGL", "2027-01-26 14:45", "CANCELLATION", "230-0000000001", "jane@example.com", "+254700000000", "Economy", "Y", "International", "CL-10001"];
const MOST_ROWS = 5000;

/* Splits a CSV file into rows. Handles quoted cells with commas, quotes and line breaks in them. */
export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const src = text.replace(/^\ufeff/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) { if (c !== '"') cell += c; else if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((v) => v.trim()));
}

export interface RowError { row: number; message: string }
/* more holds columns the portal doesn't show, such as fares. The server checks those. */
export type NewPassenger = Omit<Passenger, "id" | "status" | "updated"> & { more?: Record<string, string> };
export const EXTRA = ["booking_reference", "disruption_reason", "delay_minutes", "delay_cause", "passenger_type", "trip_type", "sales_channel", "refundable", "currency", "base_fare", "tax", "fuel_surcharge", "airport_fees", "ancillary", "total_fare", "access_expires_at", "opt_out_channels"];

/* Checks a passenger file. Row numbers match the spreadsheet, where the headings are row 1. */
export function readPassengers(text: string, lists: ListItem[], clients: Client[]): { passengers: NewPassenger[]; errors: RowError[] } {
  const [head = [], ...body] = parseCsv(text);
  const names = head.map((h) => h.toLowerCase());
  const missing = NEEDED.filter((c) => !names.includes(c));
  if (missing.length) return { passengers: [], errors: [{ row: 1, message: `These columns are missing: ${missing.join(", ")}. Download the template to see the right headings.` }] };
  const rows = body.map((cells, i) => ({ cells, row: i + 2 })).filter((r) => r.cells.some(Boolean));
  if (!rows.length) return { passengers: [], errors: [{ row: 2, message: "The file has headings but no passengers. Add at least one row." }] };
  if (rows.length > MOST_ROWS) return { passengers: [], errors: [{ row: 1, message: `The file has ${rows.length.toLocaleString("en-US")} passengers. Split it into files of ${MOST_ROWS.toLocaleString("en-US")} or fewer.` }] };

  const errors: RowError[] = [];
  const passengers: NewPassenger[] = [];
  const seen = new Map<string, number>();
  const pick = (list: string, v: string) => lists.find((x) => x.list === list && x.active && [x.code, x.label].some((k) => k.toLowerCase() === v.toLowerCase()));
  for (const { cells, row } of rows) {
    const get = (c: string) => cells[names.indexOf(c)] ?? "";
    const bad: string[] = [];
    const empty = NEEDED.filter((c) => !get(c));
    if (empty.length) bad.push(`${empty.join(", ")} ${empty.length > 1 ? "are" : "is"} empty.`);
    const pnr = get("pnr").toUpperCase(), from = get("departure_airport").toUpperCase(), to = get("arrival_airport").toUpperCase(), kind = get("disruption_type").toUpperCase().replace(/[ -]/g, "_");
    if (pnr && !/^[A-Z0-9]{5,10}$/.test(pnr)) bad.push(`pnr "${pnr}" must be 5 to 10 letters and numbers.`);
    if (from && !/^[A-Z]{3}$/.test(from)) bad.push(`departure_airport "${from}" must be a 3-letter airport code.`);
    if (to && !/^[A-Z]{3}$/.test(to)) bad.push(`arrival_airport "${to}" must be a 3-letter airport code.`);
    if (from && from === to) bad.push("departure_airport and arrival_airport are the same.");
    const when = get("scheduled_departure");
    if (when && (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(when) || Number.isNaN(Date.parse(when.replace(" ", "T"))))) bad.push(`scheduled_departure "${when}" must look like 2027-01-26 14:45.`);
    if (kind && !DISRUPTIONS[kind]) bad.push(`disruption_type "${get("disruption_type")}" must be one of ${Object.keys(DISRUPTIONS).join(", ")}.`);
    const email = get("email"), phone = get("phone"), ticket = get("ticket_number");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) bad.push(`email "${email}" isn't a full email address.`);
    if (phone && !/^\+?\d{7,15}$/.test(phone.replace(/[ -]/g, ""))) bad.push(`phone "${phone}" must be 7 to 15 numbers.`);
    if (ticket && !/^[A-Za-z0-9-]{6,20}$/.test(ticket)) bad.push(`ticket_number "${ticket}" must be 6 to 20 letters, numbers or dashes.`);
    const cabin = get("cabin_type") ? pick("Cabin Types", get("cabin_type")) : undefined, fareClass = get("ticket_class") ? pick("Ticket Classes", get("ticket_class")) : undefined;
    if (get("cabin_type") && !cabin) bad.push(`cabin_type "${get("cabin_type")}" isn't an active cabin type. Add it in Settings, Lists.`);
    if (get("ticket_class") && !fareClass) bad.push(`ticket_class "${get("ticket_class")}" isn't an active ticket class. Add it in Settings, Lists.`);
    const flightType = ROUTES.find((r) => r.toLowerCase() === get("route_type").toLowerCase()) ?? "";
    if (get("route_type") && !flightType) bad.push(`route_type "${get("route_type")}" must be one of ${ROUTES.join(", ")}.`);
    /* Most people know a client by its account or name, so those work as well as the ID. */
    const asked = get("client_id").toLowerCase(), client = asked && asked !== "-" ? clients.find((c) => c.status === "Active" && [c.id, c.id.replace("CL-", ""), c.account, c.name].some((v) => v.toLowerCase() === asked)) : undefined;
    if (asked && !client) bad.push(`client_id "${get("client_id")}" isn't an active client. Use the ID, account or name shown in Client Management.`);
    const key = [pnr, ticket || `${get("first_name")} ${get("last_name")}`.toLowerCase(), get("flight_number").toUpperCase()].join("|");
    if (seen.has(key)) bad.push(`This passenger is already on row ${seen.get(key)}.`); else seen.set(key, row);
    if (bad.length) errors.push({ row, message: bad.join(" ") });
    else passengers.push({ more: Object.fromEntries(EXTRA.map((c) => [c, get(c)]).filter(([, v]) => v)), pnr, ticket, first: get("first_name"), last: get("last_name"), email, phone, flight: get("flight_number").toUpperCase(), from, to, departs: when.slice(0, 16).replace("T", " "), disruption: DISRUPTIONS[kind], cabin: cabin?.label ?? "", ticketClass: fareClass?.label ?? "", flightType, clientId: client?.id ?? "" });
  }
  return { passengers: errors.length ? [] : passengers, errors };
}
