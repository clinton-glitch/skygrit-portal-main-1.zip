import { HANDLERS } from "../data/arrangements";
import type { Arranged } from "../data/arrangements";
import type { Activity, Client, Dashboard, ListItem, Passenger, Payment, RequestDetail, RequestRow, Section, Status, Unit } from "../types";
import { DISRUPTIONS } from "./csv";
import type { NewPassenger } from "./csv";
import { RESOLUTIONS } from "./clientRules";
import { download, http, open, serverUser } from "./http";
import type { ApiError } from "./http";
import { messages } from "./serverMessages";
import { paidCabins, policies } from "./serverPolicies";
import { reports } from "./serverReports";
import { settings } from "./serverSettings";
import { staff } from "./serverStaff";
import { LISTS, all, cash, codes, flip, forgetLists, labels, list, lists, long, major, minor, number, onOff, place, saveItem, send, stamp, utc, words } from "./serverShared";
import type { ApiItem, Area } from "./serverShared";

/* Connects the pages to the Skygrit server. The pages keep their own words and paths; this file changes both ways between those and
   the server's. The server's API: /swagger-ui/index.html on VITE_API_URL */

/* ---- Clients */
type Options = Record<"refund" | "rebooking" | "reprotection" | "compensation" | "accommodation", boolean>;
export interface ApiClient { id: number; clientName: string; managementType: "SPECIFIC" | "GENERAL"; internalAccount: string | null; email: string; businessUnit: { id: number; name: string } | null; type: string; category: string; fares: string | null; status: string; resolutionOptions: Options | null; updatedAt: string }
interface Level { name: string; approverType: string; departmentId?: number | null; userId?: number | null }
interface ApiWorkflow { resolutionOptions: Options; flowType: "SEMI_AUTOMATED" | "FULLY_AUTOMATED"; showRefundForInvoluntary: boolean; retryMethod: string; paymentTrigger?: "AUTOMATIC" | "MANUAL"; passengerCancellation?: { allowed: boolean; basis: "STATUS" | "HOURS"; hours: number | null }; approvalMode: string; notifyApprovers: boolean; levels: Level[] | null }
const TYPES: Record<string, string> = { DIRECT_SALES: "Direct Sales", INDIRECT_SALES: "Indirect Sales" };
const CATEGORIES: Record<string, string> = { CORPORATE: "Corporate", NON_CORPORATE: "Non-Corporate" };
const FARES: Record<string, string> = { REGULAR: "Regular", DISCOUNTED_PROMOTIONAL: "Discounted/Promotional", NONE: "-" };
const RETRY = { manual: "MANUAL", automated: "AUTOMATED", both: "BOTH" } as const;
const key = (option: string) => option.toLowerCase() as keyof Options;
const chosen = (o: Options | null) => RESOLUTIONS.filter((r) => o?.[key(r)]);
const asOptions = (names: string[]) => Object.fromEntries(RESOLUTIONS.map((r) => [key(r), names.includes(r)])) as Options;

const toCancel = (c: ApiWorkflow["passengerCancellation"]): Client["workflow"]["cancel"] => ({ until: !c ? "hours" : !c.allowed ? "never" : c.basis === "STATUS" ? "sent" : "hours", hours: c?.hours ?? 48 });
const toWorkflow = (w: ApiWorkflow, options: Options | null): Client["workflow"] => ({ options: chosen(options), mode: w.flowType === "FULLY_AUTOMATED" ? "full" : "semi", involuntary: w.showRefundForInvoluntary, voluntary: true, retry: w.retryMethod.toLowerCase() as Client["workflow"]["retry"], pay: w.paymentTrigger === "MANUAL" ? "manual" : "automatic", cancel: toCancel(w.passengerCancellation) });
export const toClient = (c: ApiClient): Client => ({
  id: `CL-${c.id}`, name: c.clientName, management: c.managementType === "GENERAL" ? "General" : "Specific", account: c.internalAccount ?? "-", email: c.email, type: TYPES[c.type] ?? c.type, unit: c.businessUnit?.name ?? "-", category: CATEGORIES[c.category] ?? c.category,
  fares: FARES[c.fares ?? "NONE"] ?? "-", updated: stamp(c.updatedAt).slice(0, 10), status: onOff(c.status), workflow: { options: chosen(c.resolutionOptions), mode: "semi", involuntary: true, voluntary: true, retry: "manual", pay: "automatic", cancel: toCancel(undefined) },
});
const flowPath = (id: string) => (id === "default" ? "/workflows/default" : `/clients/${number(id)}/workflow`);
/* A ticked option still doesn't reach a passenger when it is off for the whole airline, isn't offered for their kind of disruption,
   or has no active policy that pays. This says so next to the option. */
async function limits(clientId: number | null): Promise<Client["limits"]> {
  const [options, paid] = await Promise.all([http<{ category: string; status: string; disruptionTypes: string[] | null }[]>("/disruption-options"), paidCabins(clientId)]);
  const out: NonNullable<Client["limits"]> = {};
  for (const { category, status, disruptionTypes } of options) {
    const cabins = category === "REFUND" ? paid.refund : category === "COMPENSATION" ? paid.compensation : null;
    const only = [
      ...(cabins ? [`${cabins.join(" and ")} cabin only`] : []),
      ...(disruptionTypes?.length ? [`${disruptionTypes.map((t) => DISRUPTIONS[t] ?? words(t)).join(" and ")} only`] : []),
    ];
    if (status !== "ACTIVE") out[words(category)] = { text: "Off for all passengers", hidden: true };
    else if (cabins && !cabins.length) out[words(category)] = { text: "Hidden from passengers: no active policy pays it", hidden: true };
    else if (only.length) out[words(category)] = { text: only.join(". "), hidden: false };
  }
  return out;
}

async function client(id: string): Promise<Client> {
  const everyone = id === "default";
  const [flow, found] = await Promise.all([http<ApiWorkflow>(flowPath(id)), limits(everyone ? null : Number(number(id))).catch(() => undefined)]);
  if (everyone) return { id, name: "All clients", management: "General", account: "-", email: "-", type: "-", unit: "-", category: "-", fares: "-", updated: "-", status: "Active", workflow: toWorkflow(flow, flow.resolutionOptions), limits: found };
  const c = await http<ApiClient>(`/clients/${number(id)}`);
  return { ...toClient(c), workflow: toWorkflow(flow, c.resolutionOptions), limits: found };
}
/* The page doesn't show the approval levels, so the ones already set are sent back unchanged. */
async function saveWorkflow(id: string, w: Client["workflow"]) {
  const now = await http<ApiWorkflow>(flowPath(id));
  let levels = now.levels ?? [];
  if (w.mode === "semi" && !levels.length && id !== "default") levels = (await http<ApiWorkflow>("/workflows/default")).levels ?? [];
  if (!levels.length) levels = ["Verification", "Approval"].map((name) => ({ name, approverType: "ANY_AUTHORISED_USER" }));
  await http(flowPath(id), send("PUT", {
    resolutionOptions: asOptions(w.options), flowType: w.mode === "full" ? "FULLY_AUTOMATED" : "SEMI_AUTOMATED", showRefundForInvoluntary: w.involuntary, retryMethod: RETRY[w.retry], paymentTrigger: w.pay === "manual" ? "MANUAL" : "AUTOMATIC",
    passengerCancellation: { allowed: w.cancel.until !== "never", basis: w.cancel.until === "hours" ? "HOURS" : "STATUS", hours: w.cancel.hours },
    approvalMode: now.approvalMode, notifyApprovers: now.notifyApprovers, levels: w.mode === "full" ? [] : levels.map(({ name, approverType, departmentId, userId }) => ({ name, approverType, departmentId, userId })),
  }));
  return client(id);
}
async function clientBody(f: Omit<Client, "id">) {
  const unit = (await units()).find((u) => u.name === f.unit);
  if (!unit) throw new Error("Please choose a business unit.");
  const given = (v: string) => (v && v !== "-" ? v : null);
  return { clientName: f.management === "General" ? null : f.name, internalAccount: given(f.account), email: given(f.email), managementType: f.management === "General" ? "GENERAL" : "SPECIFIC", businessUnitId: Number(number(unit.id)), type: flip(TYPES)[f.type], category: flip(CATEGORIES)[f.category], fares: flip(FARES)[f.fares] ?? "NONE", resolutionOptions: f.workflow ? asOptions(f.workflow.options) : null };
}

/* ---- Business units */
interface ApiUnit { id: number; name: string; code: string; description: string | null; status: string; clientCount: number }
const toUnit = (u: ApiUnit): Unit => ({ id: `BU-${u.id}`, name: u.name, code: u.code, clients: u.clientCount, description: u.description ?? "", status: onOff(u.status) });
const units = async () => (await all<ApiUnit>("/business-units")).map(toUnit);

/* ---- Disrupted passengers */
interface ApiPassenger { id: string; pnr: string; ticketNumber: string; ticketGenerated: boolean; firstName: string; lastName: string; email: string | null; phone: string | null; flightNumber: string; departureAirport: string; arrivalAirport: string; scheduledDeparture: string; disruptionType: string; cabinType: string | null; ticketClass: string | null; routeType: string | null; clientId: number | null; status: string; updatedAt: string }
/* named adds the airline's own cabin and ticket class names, for a page that shows them. */
export async function passengers(named = false): Promise<Passenger[]> {
  const [rows, cabin, fare] = await Promise.all([all<ApiPassenger>("/disrupted-passengers"), named ? labels("Cabin Types") : words, named ? labels("Ticket Classes") : words]);
  return rows.map((p) => ({
    id: p.id, pnr: p.pnr, ticket: p.ticketGenerated ? "" : p.ticketNumber, first: p.firstName, last: p.lastName, email: p.email ?? "", phone: p.phone ?? "", flight: p.flightNumber, from: p.departureAirport, to: p.arrivalAirport,
    departs: stamp(p.scheduledDeparture).slice(0, 16), disruption: DISRUPTIONS[p.disruptionType] ?? words(p.disruptionType), cabin: cabin(p.cabinType), ticketClass: fare(p.ticketClass), status: onOff(p.status), updated: stamp(p.updatedAt).slice(0, 10), flightType: words(p.routeType), clientId: p.clientId ? `CL-${p.clientId}` : "",
  }));
}
/* The checked rows go up as one file, so either every passenger is saved or none. */
async function upload(rows: NewPassenger[]) {
  const [cabin, fare] = await Promise.all([codes("Cabin Types"), codes("Ticket Classes")]);
  const cells = rows.map((p): Record<string, string> => ({
    ...p.more, pnr: p.pnr, ticket_number: p.ticket, first_name: p.first, last_name: p.last, email: p.email, phone: p.phone, flight_number: p.flight, departure_airport: p.from, arrival_airport: p.to, scheduled_departure: p.departs,
    disruption_type: flip(DISRUPTIONS)[p.disruption], cabin_type: cabin(p.cabin), ticket_class: fare(p.ticketClass), route_type: p.flightType.toUpperCase(), client_id: p.clientId && number(p.clientId),
  }));
  const head = [...new Set(cells.flatMap(Object.keys))];
  const csv = [head, ...cells.map((c) => head.map((h) => c[h] ?? ""))].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const form = new FormData();
  form.append("file", new File([csv], "passengers.csv", { type: "text/csv" }));
  try {
    const r = await http<{ created: number; updated: number }>("/disrupted-passengers/upload", { method: "POST", body: form });
    return { added: r.created, updated: r.updated };
  } catch (e) {
    const found = (e as ApiError).details as { errors?: { row: number; message: string }[] } | null;
    if (!found?.errors?.length) throw e;
    const more = found.errors.length - 5;
    throw new Error(`Nothing was saved. ${found.errors.slice(0, 5).map((x) => `Row ${x.row}: ${x.message}`).join(" ")}${more > 0 ? ` And ${more} more.` : ""}`, { cause: e });
  }
}

/* ---- Requests */
export interface ApiSummary { reference: string; category: string; refundReason: string | null; status: string; submittedAt: string; customerName: string; email: string | null; phone: string | null; flightNumber: string; amountMinor: number | null; currency: string | null; clientId: number | null; businessUnitName: string | null; ticketClass: string | null; cabinType: string | null }
interface ApiEvent { type: string; actorName: string | null; toStatus: string | null; levelName: string | null; amountMinor: number | null; note: string | null; at: string }
interface ApiFlight { airlineName?: string; airlineCode?: string; flightNumber?: string; departureAirport?: string; arrivalAirport?: string; departureAt?: string; arrivalAt?: string; cabinType?: string; seatNumber?: string }
interface ApiHotel { hotelName?: string; hotelAddress?: string; checkIn?: string; checkOut?: string; rooms?: number; roomType?: string; meals?: string[]; airportTransfer?: boolean; costMinor?: number }
interface ApiGift { type?: string; valueMinor?: number; voucherCode?: string; voucherExpiry?: string; milesAwarded?: number }
interface Fulfilment { flight?: ApiFlight | null; accommodation?: ApiHotel | null; compensation?: ApiGift | null; paymentMethod?: string | null }
interface ApiFare { baseFareMinor?: number; taxMinor?: number; fuelSurchargeMinor?: number; airportFeesMinor?: number; ancillaryMinor?: number; totalFareMinor?: number }
interface ApiRequest {
  reference: string; category: string; status: string; submittedAt: string; reason: string | null; passengerNote: string | null; statusNote: string | null; calculatedAmountMinor: number | null; approvedAmountMinor: number | null;
  passenger: { firstName: string; lastName: string; email: string | null; phone: string | null; passengerType: string | null };
  booking: { pnr: string; bookingReference: string | null; ticketNumber: string; flightNumber: string; departureAirport: string; arrivalAirport: string; scheduledDeparture: string; cabinType: string | null; ticketClass: string | null; routeType: string | null; tripType: string | null; salesChannel: string | null; clientId: number | null; businessUnitName: string | null };
  disruption: { type: string; reason: string | null; delayMinutes: number | null; delayCause: string | null } | null; fare: ApiFare | null; policy: { policyId: string | null } | null;
  bankDetails: { accountName: string; bankCode: string; accountNumber: string } | null; processing: { system: string; handedBy: string | null; handedAt: string } | null; completion: { paymentReference: string | null } | null; fulfilment: Fulfilment | null;
  passengers: { firstName: string; lastName: string; covered: boolean; amountMinor: number | null; note: string | null }[] | null; history: ApiEvent[];
}
/* The names in "Skygrit Standard States". A server PENDING waits for the first reviewer, which is the document's Queue.
   IN_PROGRESS has one approval and waits for the next person, and REVIEW is on hold: both are Review. */
export const STATES: Record<string, Status> = { PENDING: "Queue", QUEUE: "Queue", IN_PROGRESS: "Review", REVIEW: "Review", APPROVED: "In Progress", PROCESSING: "In Progress", SUCCESSFUL: "Approved", FAILED: "Declined", DECLINED: "Declined", CANCELLED: "Cancelled" };
const PAID = ["APPROVED", "PROCESSING", "SUCCESSFUL"];
const EVENTS: Record<string, string> = { SUBMITTED: "Request submitted", ELIGIBILITY_CHECKED: "Automated eligibility check", ASSIGNED: "Assigned for review", LEVEL_APPROVED: "Approved", AMOUNT_CHANGED: "Amount changed", APPROVED: "All approvals done", SENT_TO_REVIEW: "Sent for review", RESUMED: "Back from review", DECLINED: "Request declined", PROCESSING: "Sent to be carried out", FULFILMENT_UPDATED: "Details updated", SUCCESSFUL: "Request completed", FAILED: "Request couldn't be completed", CANCELLED: "Cancelled by the passenger" };
const SYSTEMS: Record<string, string> = { PAYMENT: "Payment partner", AIRLINE: "Airline system", HOTEL: "Hotel provider", COMMUNICATION: "Messaging provider", MANUAL: "Airline staff" };
/* Leaves out anything the airline didn't send. */
const section = (title: string, rows: [string, string | null | undefined][]): Section[] => { const fields = rows.filter(([, v]) => v).map(([label, value]) => ({ label, value: value! })); return fields.length ? [{ title, fields }] : []; };

async function requests(): Promise<RequestDetail[]> {
  const [rows, fare] = await Promise.all([all<ApiSummary>("/requests"), labels("Ticket Classes")]);
  return rows.map((r) => ({ ...toRow(r), clientId: r.clientId ? `CL-${r.clientId}` : null, policyId: null, history: [], messages: [], documents: [], verification: null,
    sections: [{ title: "Booking", fields: [{ label: "Reason", value: r.refundReason ? words(r.refundReason) : "-" }, { label: "Ticket Class", value: fare(r.ticketClass) || "-" }], compare: [{ title: "Current Flight", tone: "red" as const, fields: [{ label: "Flight Number", value: r.flightNumber }] }] }] }));
}
/* Only what the Dashboard needs. */
const requestRows = async () => (await all<ApiSummary>("/requests")).map(toRow);
const toRow = (r: ApiSummary): RequestRow => {
  const refund = r.category === "REFUND";
  return { id: r.reference, date: stamp(r.submittedAt), customer: r.customerName, type: words(r.category), email: r.email ?? "-", phone: r.phone ?? "", amount: major(r.amountMinor), unit: r.businessUnitName ?? "-", status: STATES[r.status] ?? "Pending", refundId: refund ? r.reference : null, refundValue: refund && PAID.includes(r.status) ? major(r.amountMinor) : null };
};

const MEALS: Record<string, string[]> = { None: [], Breakfast: ["BREAKFAST"], Dinner: ["DINNER"], "Breakfast and dinner": ["BREAKFAST", "DINNER"], "All meals": ["BREAKFAST", "LUNCH", "DINNER"] };
const GIFTS: Record<string, string> = { "Travel voucher": "VOUCHER", Cash: "CASH", Miles: "MILES", "Cabin upgrade": "UPGRADE", "Free ticket": "FREE_TICKET" };

async function fromFulfilment(f: Fulfilment | null, reference?: string | null): Promise<Arranged | undefined> {
  const out: Record<string, string | undefined | null> = { reference };
  const { flight: x, accommodation: h, compensation: g } = f ?? {};
  if (f?.paymentMethod) out.method = f.paymentMethod.includes("_") ? words(f.paymentMethod).replace(/ (.)/g, (c) => c.toLowerCase()) : f.paymentMethod;
  if (x) Object.assign(out, { airline: x.airlineName ?? x.airlineCode, flight: x.flightNumber, from: x.departureAirport, to: x.arrivalAirport, departs: x.departureAt && stamp(x.departureAt).slice(0, 16).replace(" ", "T"), arrives: x.arrivalAt && stamp(x.arrivalAt).slice(0, 16).replace(" ", "T"), cabin: (await labels("Cabin Types"))(x.cabinType), seat: x.seatNumber });
  if (h) Object.assign(out, { hotel: h.hotelName, address: h.hotelAddress, checkIn: h.checkIn, checkOut: h.checkOut, rooms: h.rooms && String(h.rooms), roomType: words(h.roomType), meals: Object.keys(MEALS).find((k) => MEALS[k].join() === [...(h.meals ?? [])].filter((m) => m !== "SNACKS").sort((a, b) => MEALS["All meals"].indexOf(a) - MEALS["All meals"].indexOf(b)).join()) ?? h.meals?.map(words).join(", "), transfer: h.airportTransfer ? "Yes" : "No", cost: h.costMinor ? String(major(h.costMinor)) : undefined });
  if (g) Object.assign(out, { kind: flip(GIFTS)[g.type ?? ""] ?? words(g.type), value: g.milesAwarded ? `${g.milesAwarded.toLocaleString("en-US")} miles` : cash(g.valueMinor), voucher: g.voucherCode, expiry: g.voucherExpiry });
  const kept = Object.fromEntries(Object.entries(out).filter(([, v]) => v)) as Arranged;
  return Object.keys(kept).length ? kept : undefined;
}
async function toFulfilment(category: string, a: Arranged): Promise<Fulfilment> {
  if (category === "REFUND") return { paymentMethod: a.method };
  if (category === "ACCOMMODATION") return { accommodation: { hotelName: a.hotel, hotelAddress: a.address, checkIn: a.checkIn, checkOut: a.checkOut, rooms: Number(a.rooms), roomType: a.roomType.toUpperCase(), meals: MEALS[a.meals] ?? [], airportTransfer: a.transfer === "Yes", costMinor: a.cost ? minor(Number(a.cost)) : undefined } };
  if (category === "COMPENSATION") {
    const amount = Number(a.value.replace(/[^\d.]/g, "")), miles = a.kind === "Miles", money = ["Cash", "Travel voucher"].includes(a.kind);
    if ((miles || money) && !amount) throw new Error("Value must be a number, such as 50,000.");
    return { compensation: { type: GIFTS[a.kind], ...(miles ? { milesAwarded: Math.round(amount) } : amount ? { valueMinor: minor(amount) } : {}), voucherCode: a.voucher, voucherExpiry: a.expiry } };
  }
  const own = serverUser()?.tenant;
  return { flight: { ...(a.airline.toLowerCase() === own?.name.toLowerCase() ? { airlineCode: own.airlineCode } : {}), airlineName: a.airline, flightNumber: a.flight.replace(/\s/g, ""), departureAirport: a.from, arrivalAirport: a.to, departureAt: utc(a.departs), arrivalAt: utc(a.arrives), cabinType: (await codes("Cabin Types"))(a.cabin), seatNumber: a.seat } };
}

const at = (id: string) => `/requests/${encodeURIComponent(id)}`;
interface ApiPayouts { enabled: boolean; trigger: string; canPay: boolean; canRetry: boolean; inProgress: boolean; blockedReason: string | null; attempts: { status: Payment["attempts"][number]["status"]; amountMinor: number; providerReference: string | null; accountName: string | null; failureReason: string | null; startedBy: string; createdAt: string }[] }
const toPayment = (p: ApiPayouts): Payment => ({
  automatic: p.trigger === "AUTOMATIC", canPay: p.canPay, canRetry: p.canRetry, moving: p.inProgress, blocked: p.blockedReason,
  attempts: p.attempts.map((a) => ({ status: a.status, amount: major(a.amountMinor), reference: a.providerReference, bankName: a.accountName, reason: a.failureReason, by: a.startedBy, at: long(a.createdAt) })),
});
async function request(id: string): Promise<RequestDetail> {
  const [r, messages, documents, cabin, fare] = await Promise.all([http<ApiRequest>(at(id)), http<{ sender: string; body: string; sentAt: string }[]>(`${at(id)}/messages`), http<{ id: string; fileName: string; sizeBytes: number; uploadedAt: string }[]>(`${at(id)}/documents`), labels("Cabin Types"), labels("Ticket Classes")]);
  const { passenger: p, booking: b, disruption: d, fare: f } = r;
  const type = words(r.category), refund = r.category === "REFUND", paid = PAID.includes(r.status);
  /* Only a request that pays into a bank account has payments to show. */
  const payouts = r.bankDetails && (refund || r.category === "COMPENSATION") ? await http<ApiPayouts>(`${at(id)}/payouts`) : null;
  const ups = r.history.filter((h) => h.type === "LEVEL_APPROVED"), [one, last] = [ups[0], ups.length > 1 ? ups[ups.length - 1] : undefined];
  return {
    id: r.reference, date: stamp(r.submittedAt), customer: `${p.firstName} ${p.lastName}`, type, email: p.email ?? "-", phone: p.phone ?? "", amount: major(r.approvedAmountMinor ?? r.calculatedAmountMinor), unit: b.businessUnitName ?? "-", status: STATES[r.status] ?? "Pending",
    refundId: refund ? r.reference : null, refundValue: refund && paid ? major(r.approvedAmountMinor) : null, clientId: b.clientId ? `CL-${b.clientId}` : null, policyId: r.policy?.policyId ? `${r.policy.policyId}${b.routeType ? `~${b.routeType}` : ""}` : null,
    sections: [
      ...section("Passenger Information", [["Full Name", `${p.firstName} ${p.lastName}`], ["Passenger Type", words(p.passengerType)], ["Contact Email", p.email], ["Contact Phone", p.phone]]),
      ...section("Booking Information", [["PNR", b.pnr], ["Booking Reference", b.bookingReference], ["Ticket Number", b.ticketNumber], ["Flight Number", b.flightNumber], ["Departure Airport", b.departureAirport], ["Arrival Airport", b.arrivalAirport], ["Scheduled Departure", stamp(b.scheduledDeparture).slice(0, 16)], ["Cabin Type", cabin(b.cabinType)], ["Ticket Class", fare(b.ticketClass)], ["Flight Type", words(b.routeType)], ["Trip Type", words(b.tripType)], ["Sales Channel", words(b.salesChannel)]]),
      ...section("Disruption Information", d ? [["Disruption Type", words(d.type)], ["Reason Given", d.reason], ["Delay", d.delayMinutes ? `${d.delayMinutes} minutes` : ""], ["Cause", words(d.delayCause)]] : []),
      ...section("What the Passenger Asked For", [["Refund Reason", words(r.reason)], ["Amount", cash(r.calculatedAmountMinor)], ["Passenger's Note", r.passengerNote], ...(r.passengers ?? []).filter((x) => (r.passengers?.length ?? 0) > 1 || x.note).map((x): [string, string] => [`${x.firstName} ${x.lastName}`, x.covered ? cash(x.amountMinor) || "Included" : x.note ?? "Not covered"])]),
      ...section("Pay To", r.bankDetails ? [["Account Name", r.bankDetails.accountName], ["Account Number", r.bankDetails.accountNumber], ["Bank Code", r.bankDetails.bankCode]] : []),
    ],
    fare: refund && f ? { base: major(f.baseFareMinor), taxes: major(f.taxMinor), fuel: major(f.fuelSurchargeMinor), service: major(f.airportFeesMinor), ancillary: major(f.ancillaryMinor), total: major(f.totalFareMinor) } : undefined,
    history: r.history.map((h) => ({ title: `${EVENTS[h.type] ?? words(h.type)}${h.levelName ? `: ${h.levelName}` : ""}`, by: h.actorName ?? "System", at: long(h.at), note: [h.type === "AMOUNT_CHANGED" ? cash(h.amountMinor) : "", h.note].filter(Boolean).join(". ") || undefined })),
    messages: messages.map((m) => ({ from: m.sender === "STAFF" ? "staff" : "customer", text: m.body, at: long(m.sentAt) })),
    documents: documents.map((x) => ({ id: x.id, name: x.fileName, size: x.sizeBytes < 1048576 ? `${Math.max(1, Math.round(x.sizeBytes / 1024))} KB` : `${(x.sizeBytes / 1048576).toFixed(1)} MB`, at: long(x.uploadedAt) })),
    verification: one ? { verifier: one.actorName ?? "-", comment: one.note ?? "Approved", at: long(one.at), ...(last ? { approver: last.actorName ?? "-", approverComment: last.note ?? "Approved", approvedAt: long(last.at) } : {}) } : null,
    processing: r.processing ? { handler: SYSTEMS[r.processing.system] ?? HANDLERS[type], by: r.processing.handedBy ?? "", at: long(r.processing.handedAt) } : undefined,
    arranged: await fromFulfilment(r.fulfilment, r.completion?.paymentReference), failure: r.status === "FAILED" ? r.statusNote ?? "No reason was given." : undefined,
    payment: payouts && (payouts.enabled || payouts.attempts.length) ? toPayment(payouts) : undefined,
  };
}

async function decide(id: string, { action, value, comment = "" }: { action: "approve" | "decline" | "review"; value?: number; comment?: string }) {
  if (action !== "approve") { await http(`${at(id)}/${action}`, send("POST", { reason: comment.trim() })); return; }
  const now = await http<ApiRequest>(at(id)), before = now.approvedAmountMinor ?? now.calculatedAmountMinor;
  const changed = value !== undefined && before !== null && minor(value) !== before;
  if (changed && now.category !== "REFUND") throw new Error("Only a refund's amount can be changed. Please keep the original amount.");
  if (changed && !comment.trim()) throw new Error("Please add a comment to explain the new amount.");
  /* A request on hold has to go back to its place before it can be approved. */
  if (now.status === "REVIEW") await http(`${at(id)}/resume`, send("POST", {}));
  await http(`${at(id)}/approve`, send("POST", { ...(comment.trim() ? { comment: comment.trim() } : {}), ...(changed ? { amountMinor: minor(value!) } : {}) }));
}

/* ---- Dashboard */
interface Card { value: number; changePercent: number | null }
interface ApiDashboard { cards: { totalRefunds: Card; totalCancellations: Card; settled: { currency: string; amountMinor: number; changePercent: number | null }[] }; awaitingApprovalNow: number; pendingApprovals: ApiSummary[]; recentActivity: { action: string; title: string; summary: string; at: string }[] }
async function dashboard(): Promise<Dashboard> {
  const d = await http<ApiDashboard>("/dashboard"), paid = d.cards.settled.find((s) => s.currency === serverUser()?.tenant.defaultCurrency);
  const kind = (action: string): Activity["kind"] => (/DECLINE|CANCEL|FAIL/.test(action) ? "cancel" : /POLICY/.test(action) ? "policy" : "other");
  return {
    totals: { refunds: d.cards.totalRefunds.value, pending: d.awaitingApprovalNow, cancellations: d.cards.totalCancellations.value, settled: major(paid?.amountMinor) },
    changes: { refunds: d.cards.totalRefunds.changePercent, cancellations: d.cards.totalCancellations.changePercent, settled: paid?.changePercent ?? null },
    pending: d.pendingApprovals.slice(0, 5).map(toRow), activity: d.recentActivity.map((a) => ({ kind: kind(a.action), title: a.title, text: a.summary, at: a.at })),
  };
}

export const openDocument = async (request: string, doc: { id?: string; name: string }) => {
  const url = URL.createObjectURL(await download(`${at(request)}/documents/${encodeURIComponent(doc.id ?? "")}`));
  Object.assign(document.createElement("a"), { href: url, download: doc.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

const parts = (path: string) => path.split("?")[0].split("/").filter(Boolean).map(decodeURIComponent);
/* The other areas each have their own file. */
const AREAS: Record<string, Area> = { ...policies, ...staff, ...messages, ...reports, ...settings };
const unknown = (): never => { throw new Error("This isn't connected to the server yet."); };

export const server = {
  get: async <T,>(path: string): Promise<T> => {
    const [area, id, ...rest] = parts(path);
    if (AREAS[area]?.get) return (await AREAS[area].get([id, ...rest].filter(Boolean), new URLSearchParams(path.split("?")[1]))) as T;
    const load = async (): Promise<unknown> => {
      if (area === "auth") return id === "none" ? { valid: false, email: "" } : open("/auth/password/verify", { token: id });
      if (area === "dashboard") return dashboard();
      if (area === "clients") return id ? client(id) : (await all<ApiClient>("/clients")).map(toClient);
      if (area === "units") return units();
      if (area === "passengers") return passengers(true);
      if (area === "lists") return id ? list(id) : lists();
      if (area === "requests" && id === "rows") return requestRows();
      if (area === "requests" && rest[0] === "account-check") return http(`${at(id)}/payouts/account-check`);
      if (area === "requests") return id ? request(id) : requests();
      return unknown();
    };
    return (await load()) as T;
  },

  post: async <T,>(path: string, body: object): Promise<T> => {
    const [area, id, action] = parts(path);
    if (AREAS[area]?.post) return (await AREAS[area].post([id, action].filter(Boolean), body as never)) as T;
    const work = async (): Promise<unknown> => {
      if (area === "auth") return id === "forgot" ? open("/auth/password/forgot", body) : open("/auth/password/reset", body);
      if (area === "clients") return toClient(await http<ApiClient>("/clients", send("POST", await clientBody(body as Client))));
      if (area === "units") { const { name, code, description } = body as Unit; return toUnit(await http<ApiUnit>("/business-units", send("POST", { name, code, description }))); }
      if (area === "passengers") return upload((body as { passengers: NewPassenger[] }).passengers);
      if (area === "lists" && id === "order") {
        const { ids } = body as { ids: string[] }, now = await lists();
        try { for (const [i, x] of ids.entries()) { const item = now.find((l) => l.id === x); if (item && item.raw.displayOrder !== i + 1) await saveItem(item, { displayOrder: i + 1 }); } } finally { forgetLists(); }
        return lists();
      }
      if (area === "lists") {
        const { list: name, label, code } = body as ListItem, slug = flip(LISTS)[name];
        const top = Math.max(0, ...(await list(name, true)).map((x) => x.raw.displayOrder));
        const raw = await http<ApiItem>(`/lists/${slug}`, send("POST", { label, code, displayOrder: top + 1 }));
        forgetLists();
        return { id: `${slug}~${raw.id}`, list: name, label, code: raw.code, active: raw.active, order: top + 1 };
      }
      if (area === "requests") {
        if (action === "messages") await http(`${at(id)}/messages`, send("POST", { body: (body as { text: string }).text }));
        else if (action === "pay") await http(`${at(id)}/process`, send("POST", { system: "PAYMENT" }));
        else if (action === "pay-again") await http(`${at(id)}/payouts/retry`, send("POST", body));
        else if (action === "complete") {
          const { outcome, arranged, note } = body as { outcome: Status; arranged?: Arranged; note?: string };
          const { category } = await http<ApiRequest>(at(id));
          await http(`${at(id)}/complete`, send("POST", outcome === "Approved" ? { outcome: "SUCCESSFUL", paymentReference: arranged?.reference, details: await toFulfilment(category, arranged!) } : { outcome: "FAILED", note }));
        } else await decide(id, body as Parameters<typeof decide>[1]);
        return request(id);
      }
      return unknown();
    };
    return (await work()) as T;
  },

  put: async <T,>(path: string, body: object): Promise<T> => {
    const [area, id] = parts(path);
    if (AREAS[area]?.put) return (await AREAS[area].put([id], body as never)) as T;
    const work = async (): Promise<unknown> => {
      if (area === "clients") {
        const { workflow, ...profile } = body as Client;
        if (workflow) return saveWorkflow(id, workflow);
        return toClient(await http<ApiClient>(`/clients/${number(id)}`, send("PUT", await clientBody(profile as Client))));
      }
      if (area === "units") {
        const { status, name, code, description } = body as Unit, to = `/business-units/${number(id)}`;
        return toUnit(await (status ? http<ApiUnit>(`${to}/status`, send("PATCH", { status: status.toUpperCase() })) : http<ApiUnit>(to, send("PUT", { name, code, description }))));
      }
      if (area === "passengers") return http(`/disrupted-passengers/${encodeURIComponent(id)}/status`, send("PATCH", { status: (body as Passenger).status.toUpperCase() }));
      if (area === "lists") {
        const { active, label } = body as Partial<ListItem>;
        try {
          if (active !== undefined) return await http(`${place(id)}/status`, send("PATCH", { active }));
          const item = (await list(LISTS[id.split("~")[0]], true)).find((x) => x.id === id);
          return item ? await saveItem(item, { label }) : unknown();
        } finally { forgetLists(); }
      }
      if (area === "requests") {
        const { arranged } = body as { arranged: Arranged }, { category } = await http<ApiRequest>(at(id));
        await http(`${at(id)}/fulfilment`, send("PUT", await toFulfilment(category, arranged)));
        return request(id);
      }
      return unknown();
    };
    return (await work()) as T;
  },

  del: async (path: string) => {
    const [area, id] = parts(path);
    if (AREAS[area]?.del) return AREAS[area].del([id]);
    if (area === "clients") return http(`/clients/${number(id)}`, send("DELETE"));
    if (area === "units") throw new Error("A business unit can't be deleted. You can deactivate it instead.");
    return unknown();
  },
};
