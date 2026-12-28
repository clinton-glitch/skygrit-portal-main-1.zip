/* Sample data from the Figma file. Replace it with real data when the backend is ready. */
import { careRules } from "../data/careRules";
import { POLICY_CATEGORIES } from "../data/policyMatrix";
import { startingCabinRates } from "../lib/cabins";
import { generalName, policyName, startingOptions } from "../lib/clientRules";
import { findPolicy } from "../lib/policyMatch";
import type { Activity, AirlineSettings, AuditEntry, Channel, Client, Delivery, Field, ListItem, MySettings, Passenger, Policy, RequestDetail, Role, Section, Setting, Status, SupportRequest, Template, Trigger, Unit, User } from "../types";

export const currentStaff = { name: "Arike Motunde", first: "Arike", initials: "AM", role: "Admin Officer" };

/* ---------------------------------------------------------------- requests */

const F = (text: string): Field[] => text.trim().split("\n").map((l) => { const [label, value] = l.trim().split("|"); return { label, value }; });

const passengerInfo = (name: string, email: string, phone: string): Section => ({ title: "Passenger Information", fields: [
  { label: "Full Name", value: name }, { label: "Passenger Type", value: "Adult" },
  { label: "Contact Email", value: email }, { label: "Contact Phone", value: phone }] });

const LOS = "Murtala Muhammed International Airport";
function bookingInfo(...[ref, pnr, ticket, trip, status, flight, cabin, fare, seat, bag, from, fromCode, to, toCode, date, dep, arr]: string[]): Section {
  return { title: "Booking Information", fields: F(`Booking Reference|${ref}
    PNR|${pnr}
    Ticket Number|${ticket}
    Trip Type|${trip}
    Booking Status|${status}
    Airline Name|RwandAir
    Airline Code|WB
    Flight Number|${flight}
    Cabin Type|${cabin}
    Fare/Ticket Class|${fare}
    Seat Number|${seat}
    Baggage Allowance|${bag}
    Departure Airport|${from}
    Departure Code|${fromCode}
    Arrival Airport|${to}
    Arrival Code|${toCode}
    Departure Date|${date}
    Departure Time|${dep}
    Arrival Date|${date}
    Arrival Time|${arr}`) };
}

function fare(total: number) {
  const base = Math.max(total - 16000, 0);
  return { base, taxes: total >= 16000 ? 10000 : 0, fuel: total >= 16000 ? 5000 : 0, service: total >= 16000 ? 1000 : total, ancillary: 0, total };
}

function detailSections(r: RequestDetail): Section[] {
  const info = passengerInfo(r.customer, r.email, r.phone);
  switch (r.type) {
    case "Accommodation": return [info,
      bookingInfo("BC59832", "GHIJKL", "0852345678902", "Round-trip", "Disrupted", "WB 205", "Economy", "Saver", "22C", "23kg", LOS, "LOS", "Port Harcourt International Airport", "PHC", "November 14, 2023", "14:00", "15:30"),
      { title: "Disruption Information", fields: F(`Disruption Type|Flight Cancellation
        Disruption Duration|18 Hours
        Disruption Date|November 14, 2023
        Departure Terminal|Terminal 1
        Arrival Terminal|Terminal 2`), note: { label: "Disruption Remarks", value: "Flight cancelled due to operational reasons. Passengers rerouted." } },
      { title: "Hotel Information", fields: F(`Hotel Name|Eko Hotel & Suites
        Hotel Contact|+234 1 234 5678
        Check-in Date|November 14, 2023
        Check-out Date|November 15, 2023
        Number of Nights|1
        Room Type|Double
        Number of Rooms|1
        Hotel Booking Status|Confirmed`), note: { label: "Hotel Address", value: "Plot 1415 Adetokunbo Ademola Street, Victoria Island, Lagos" } },
      { title: "Welfare Benefits", fields: F(`Meal Voucher Provided|Yes
        Meal Voucher Amount|₦15,000
        Meal Type|Dinner
        Airport Transfer|Yes
        Pickup Location|LOS Terminal 1
        Drop-off Location|Eko Hotel
        Transport Vendor|RwandAir Ground Services
        Vehicle Type|Sedan
        Lounge Access|Yes
        Internet Access|Yes
        Special Assistance|No`) },
      { title: "Accommodation Claim", fields: F(`Eligibility|Eligible
        Provider|Eko Hotel & Suites
        Accommodation Cost|₦${r.amount.toLocaleString("en-NG")}`) }];
    case "Rebooking": return [info,
      bookingInfo("CD70943", "MNOPQR", "0852345678903", "One-way", "Disrupted", "WB 310", "Economy", "Flex", "5B", "30kg", LOS, "LOS", "Mallam Aminu Kano International Airport", "KAN", "November 13, 2023", "09:00", "11:00"),
      { title: "Flight Information", compare: [
        { title: "Current Flight", tone: "red", fields: F(`Flight Number|WB 310
          Departure Airport|${LOS} (LOS)
          Arrival Airport|Mallam Aminu Kano International Airport (KAN)
          Departure Date|November 13, 2023
          Departure Time|09:00
          Arrival Date|November 13, 2023
          Arrival Time|11:00
          Cabin Type|Economy
          Fare Class|Flex
          Seat|5B
          Baggage|30kg`) },
        { title: "New Flight", tone: "green", fields: F(`Flight Number|WB 315
          Departure Airport|${LOS} (LOS)
          Arrival Airport|Mallam Aminu Kano International Airport (KAN)
          Departure Date|November 14, 2023
          Departure Time|09:00
          Arrival Date|November 14, 2023
          Arrival Time|11:00
          Cabin Type|Economy
          Fare Class|Flex
          Seat|10F
          Baggage|30kg`) }] },
      { title: "Rebooking Details", fields: F(`Rebooking Reference ID|${r.id.replace("REQ", "RBK")}
        Rebooking Reason|Flight Delay
        Cabin Change Type|Same Cabin
        Fare Difference|₦0
        Rebooking Fee|₦10,000
        Payment Method|Card
        Payment Status|Paid
        Refund Eligibility|Not Eligible`) }];
    case "Reprotection": return [info,
      bookingInfo("DE81054", "STUVWX", "0852345678904", "Round-trip", "Disrupted", "WB 420", "Business", "Business Flex", "2A", "40kg", LOS, "LOS", "Abuja Airport", "ABV", "November 12, 2023", "16:00", "17:00"),
      { title: "Original vs. Reprotected Flight", compare: [
        { title: "Original Flight", tone: "red", fields: F(`Airline|RwandAir (WB)
          Flight Number|WB 420
          Departure|${LOS} (LOS)
          Arrival|Abuja Airport (ABV)
          Departure Date/Time|November 12, 2023 16:00
          Arrival Date/Time|November 12, 2023 17:00
          Cabin|Business
          Fare Class|Business Flex`) },
        { title: "Reprotected Flight", tone: "green", fields: F(`New Airline|RwandAir (WB)
          New Flight Number|WB 425
          Interline/Codeshare|No
          New Departure|${LOS} (LOS)
          New Arrival|Abuja Airport (ABV)
          New Dep. Date/Time|November 12, 2023 19:00
          New Arr. Date/Time|November 12, 2023 20:00
          New Cabin|Business`) }] },
      { title: "Reprotection Details", fields: F(`Reprotection Reference ID|${r.id.replace("REQ", "RPT")}
        Reprotection Reason|Overbooking
        Reprotection Type|Same Airline
        Acceptance Date|November 12, 2023
        Cabin Change Type|Same Cabin
        Fare Difference|₦0
        Refund Eligibility|Not Eligible
        Compensation Eligibility|Eligible
        Compensation Value|₦50,000`) }];
    case "Compensation": return [info,
      bookingInfo("IJ36509", "WXYZAB", "0852345678909", "One-way", "Confirmed", "WB 970", "Economy", "Economy Saver", "20A", "23kg", "Nnamdi Azikiwe International Airport", "ABV", LOS, "LOS", "November 7, 2023", "15:00", "16:00"),
      { title: "Disruption Information", fields: F(`Disruption Type|Denied Boarding
        Disruption Date|November 7, 2023`), note: { label: "Disruption Remarks", value: "Passenger denied boarding due to overbooking on WB 970." } },
      { title: "Compensation Claim Information", fields: F(`Claim Reference ID|${r.id.replace("REQ", "CMP")}
        Compensation Reason|Denied Boarding
        Claim Submission Date|November 7, 2023
        Compensation Type|Voucher
        Compensation Value/Amount|₦${r.amount.toLocaleString("en-NG")}
        Compensation Eligibility|Eligible
        Compensation SLA/TAT|5 Business Days
        Payment Method|Voucher`) }];
    default: return [info,
      bookingInfo("AC48721", "ABCDEF", "0852345678901", "One-way", "Confirmed", "WB 101", "Economy", "Yanky", "12A", "23kg", LOS, "LOS", "Nnamdi Azikiwe International Airport", "ABV", "December 10, 2023", "07:00", "08:00"),
      { title: "Request Details", fields: F(`Request ID|${r.id}
        Flight Date|December 10, 2023
        Ticket Class|Yanky
        Reason|No show
        Route|Domestic
        Ticket Type|Individual
        Ticket Sales (Booking Source)|${!r.clientId ? "-" : clients.find((c) => c.id === r.clientId)?.type === "Indirect Sales" ? "Travel agent" : "Direct from airline"}`) }];
  }
}

const seedHistory = (): RequestDetail["history"] => [
  { title: "Request submitted", by: "Customer", at: "November 15, 2023 at 09:15 AM" },
  { title: "Automated eligibility check", by: "System", result: "Awaiting Review", at: "November 15, 2023 at 09:15 AM" },
  { title: "Assigned for review", by: "System", at: "November 15, 2023 at 09:15 AM" }];

export const ROWS: [string, string, string, number, string][] = [
  ["2020-05-03 08:14:01", "Jason Njoku", "michelle.rivera@example.com", 534000, "Commercial"],
  ["2020-05-01 06:05:46", "Chinbuike Victor", "michael.mitc@example.com", 135000, "Commercial"],
  ["2020-05-03 08:14:01", "Jason Njoku", "kenzi.lawson@example.com", 10000, "Others"],
  ["2020-05-02 07:10:15", "Chinbuike Victor", "debra.holt@example.com", 335000, "Commercial"],
  ["2020-05-02 07:10:15", "Jason Njoku", "georgia.young@example.com", 51000, "Commercial"],
  ["2020-05-02 07:10:15", "Jason Njoku", "georgia.young@example.com", 135000, "Non-Commercial"],
  ["2020-05-02 07:10:15", "Jason Njoku", "georgia.young@example.com", 10000, "Non-Commercial"],
  ["2020-05-02 07:10:15", "Jason Njoku", "georgia.young@example.com", 45000, "Non-Commercial"],
  ["2020-05-02 07:10:15", "Jason Njoku", "georgia.young@example.com", 55000, "Others"],
  ["2020-05-02 07:10:15", "Jason Njoku", "georgia.young@example.com", 455000, "Others"]];

function seedRequests() {
  const out: RequestDetail[] = [];
  const add = (n: number, row: (typeof ROWS)[0], type: string, status: Status) => {
    const [date, customer, email, amount, unit] = row;
    /* Sample links. The server sends the client on the booking and the policy it used. */
    const name = n % 10 === 0 ? "" : type === "Reprotection" ? COMPANIES : unit === "Commercial" ? [EVERYONE, "Shell", "Wakanow"][n % 3] : unit === "Others" ? "June Infra" : "Chevron";
    const from = clients.find((x) => x.name === name);
    const used = findPolicy(policies, "Domestic", type === "Reprotection" && from ? "Business" : "Economy", from);
    const r: RequestDetail = { clientId: from?.id ?? null, policyId: used?.id ?? null, id: `REQ-${n}`, date, customer, type, email, phone: `+234 80${(n % 9) + 1} 234 56${String(n % 100).padStart(2, "0")}`, amount, unit, status,
      refundId: ["Cancellation", "Refund"].includes(type) ? `REQ-${n}` : null, refundValue: ["Approved", "In Progress"].includes(status) ? amount : null, history: seedHistory(), messages: [], documents: [], verification: null, sections: [] };
    if (status !== "Pending") r.history.push({ title: `Moved to ${status}`, by: "System", at: "November 15, 2023 at 09:15 AM" });
    r.sections = detailSections(r);
    if (["Cancellation", "Refund"].includes(type)) r.fare = fare(amount);
    if (status === "Review") {
      r.messages = [
        { from: "customer", text: "I've attached my medical certificate for the emergency situation that prevented me from taking the flight.", at: "Nov 15, 2023 at 09:15 AM" },
        { from: "staff", text: "Thank you for your submission. Your request is being reviewed by our team.", at: "Nov 15, 2023 at 09:20 AM" }];
      r.documents = [
        { name: "Medical Certificate.pdf", size: "1.2 MB", at: "November 15, 2023" },
        { name: "Flight Confirmation.pdf", size: "0.8 MB", at: "November 15, 2023" }];
      r.verification = { verifier: "Isaiah Victoria", comment: "Successfully verified", at: "23/05/2022, 05:48:45" };
    }
    out.push(r);
  };
  const allTypes = ["Cancellation", "Refund", "Cancellation", "Refund", "Refund", "Refund", "Refund", "Cancellation", "Refund", "Cancellation"];
  ROWS.forEach((row, i) => add(10001 + i, row, allTypes[i], "Pending"));
  (["Approved", "Review", "In Progress", "Declined"] as Status[]).forEach((s, i) => { add(10011 + i, ROWS[i], "Cancellation", s); add(10015 + i, ROWS[i + 4], "Refund", s); });
  const mix: Status[] = ["Approved", "Pending", "Review", "Pending", "In Progress", "Declined", "Pending", "Pending", "Pending", "Pending"];
  ["Accommodation", "Rebooking", "Reprotection", "Compensation"].forEach((t, k) => ROWS.forEach((row, i) => add(20001 + k * 1000 + i, row, t, mix[i])));
  return out;
}

/* ---------------------------------------------------------------- policies */

const CLASSES = ["Yanky", "Mike", "X-Ray", "India", "Nancy", "Bravo"];
/* Refund rules from the "Airline Cancellation & Refund rules" tab. Timelines are from the "DB Table structure" tab.
   limit is the time rule for the reason. base and penalty can differ for the first ticket class (Yanky). */
const REFUND_RULES: { reason: string; timeline: string; limit?: [string, string]; base: string[]; other: string; penalty: string[] }[] = [
  { reason: "No show", timeline: "14 days", base: ["100%", "30%"], other: "0%", penalty: ["₦10,000", "₦2,000"] },
  { reason: "Flight delayed", timeline: "Hourly", limit: ["Minimum Delay (hours)", "3"], base: ["70%"], other: "1%", penalty: ["₦1,000"] },
  { reason: "Personal reasons", timeline: "7 days", limit: ["Minimum Hours Before Flight", "48"], base: ["100%"], other: "100%", penalty: ["₦500"] },
  { reason: "Missed flight", timeline: "Next day", limit: ["Maximum Minutes Late", "20"], base: ["50%"], other: "1%", penalty: ["₦1,500"] },
  { reason: "Flight cancelled", timeline: "Instant", base: ["100%"], other: "100%", penalty: ["₦0"] },
];

const partnerRates = (statuses: string[]) => ([["Air Peace", ["80%", "0%", "100%", "100%", "0%", "1", "2"]], ["Ibom Air", ["60%", "0%", "80%", "100%", "0%", "1", "2"]], ["ValueJet", ["70%", "0%", "90%", "100%", "0%", "1", "2"]]] as [string, string[]][])
  .map(([partner, values], i) => ({ partner, values, status: statuses[i] }));

export function seedPolicy(id: string, name: string, status: Policy["status"], summary: string, route: string, cabin: string, client: string, classes = CLASSES): Policy {
  const on = [true, false, true, false, true, true, true, true, true, true, false, false, true];
  let k = 0;
  const refund: Policy["refund"] = {};
  for (const r of REFUND_RULES) {
    const all = (v: string) => classes.map(() => v);
    const each = (v: string[]) => classes.map((c) => v[CLASSES.indexOf(c)] ?? v[v.length - 1]);
    refund[r.reason] = [{ label: "Refund Timeline", values: all(r.timeline) }, ...(r.limit ? [{ label: r.limit[0], values: all(r.limit[1]) }] : []), { label: "Base Fare", values: each(r.base) },
      ...["Taxes & Govt. Fees", "Fuel Surcharge", "Airport Service Fees", "Ancillary (seat + bag)"].map((label) => ({ label, values: all(r.other) })), { label: "Penalty Fee", values: each(r.penalty) }];
  }
  return { id, name, status, summary, updated: "2023-10-15", policyName: policyName(route, cabin, client), description: summary, route, cabin, client, classes: [...classes],
    matrix: Object.entries(POLICY_CATEGORIES).map(([category, subs]) => ({ category, rows: subs.map((label) => { const v = on[k++]; return { label, values: classes.map(() => v) }; }) })),
    refund, care: careRules(route),
    /* Outbound rates are from the sheet (Table 16: Rerouting). Inbound starts with the same rates until the airline sets its own. */
    reprotection: { inbound: partnerRates(["Approved", "Approved", "Pending"]), outbound: partnerRates(["Declined", "Approved", "Pending"]), ...startingCabinRates(cabin) },
    compensation: { rows: ([["2 - 3 hours", ["₦5,000", "₦7,500", "₦10,000", "₦15,000", "₦20,000", "₦30,000"]], ["3 - 4 hours", ["₦10,000", "₦15,000", "₦20,000", "₦20,000", "₦20,000", "₦30,000"]],
      ["4 - 6 hours", ["₦15,000", "₦22,000", "₦30,000", "₦35,000", "₦40,000", "₦50,000"]], ["6+ hours", ["₦25,000", "₦37,500", "₦50,000", "₦60,000", "₦70,000", "₦80,000"]]] as [string, string[]][]).map(([label, values]) => ({ label, values: classes.map((c) => values[CLASSES.indexOf(c)] ?? "₦0") })),
      applies: { Technical: true, Operational: true, "Crew Related": true, Overbooking: true },
      excluded: { Weather: true, "Force Majeure": true, "Security Threats": true, "Air Traffic Control": true, "Passenger Health": true },
      requirements: { "Passenger checked in": true, "At gate on time": true, "Valid travel documents": true } } };
}

/* ----------------------------------------------------------- notifications */

const BODY = "Dear {{passenger_name}},\n\nYour booking is confirmed!\n\nPNR: {{pnr}}\nFlight: {{flight_number}}\nDeparture: {{departure_time}}\n\nThank you for choosing us!";
const PERMS: Record<string, string[]> = {
  users: ["Can Add Users", "Can Delete User", "Can View User", "Can Edit Users"], waiver: ["Can Approve Waiver", "Can Decline Waiver", "Can View Waiver"],
  policy: ["Can Add Policy", "Can Delete Policy", "Can View Policy", "Can Edit Policy"], audit: ["Can View Audit", "Can Download Audit"], reports: ["Can View Report", "Can Download Report"] };

function seedDeliveries() {
  const t = "Flight Delay Notification";
  return [["Booking Confirmation", "michelle.rivera@example.com", "Email", "Pending", "2020-05-03 08:14:01"], [t, "michael.mitc@example.com", "Email", "Delivered", "2020-05-01 06:05:46"],
    [t, "+2348045678901", "SMS", "Delivered", "2020-05-03 08:14:01"], [t, "debra.holt@example.com", "Email", "Delivered", "2020-05-02 07:10:15"], [t, "+2348034567890", "SMS", "Failed", "2020-05-02 07:10:15"],
    [t, "georgia.young@example.com", "Email", "Delivered", "2020-05-02 07:10:15"], [t, "+2348090123456", "SMS", "Pending", "2020-05-02 07:10:15"], [t, "georgia.young@example.com", "Email", "Delivered", "2020-05-02 07:10:15"],
    [t, "+2348190123456", "SMS", "Delivered", "2020-05-02 07:10:15"], [t, "georgia.young@example.com", "Email", "Delivered", "2020-05-02 07:10:15"]]
    .map(([template, recipient, channel, status, at], i) => ({ id: `DLV-${i + 1}`, template, recipient, channel, status, sentAt: at, deliveredAt: status === "Delivered" ? at : "-" }));
}

/* ------------------------------------------------------------------ lists */

const clients: Client[] = [["Wakanow", "WKN12345", "michelle.rivera", "Indirect Sales", "Commercial", "Corporate", "-"], ["Travelport", "TVL12345", "michael.mitc", "Indirect Sales", "Commercial", "Corporate", "-"], ["Sabre", "SAB12345", "kenzi.lawson", "Indirect Sales", "Others", "Corporate", "-"],
    ["NNPC", "NNP12345", "debra.holt", "Direct Sales", "Commercial", "Corporate", "-"], ["Shell", "SHL123455", "georgia.young", "Direct Sales", "Commercial", "Corporate", "-"], ["Chevron", "CHE12345", "georgia.young", "Direct Sales", "Non-Commercial", "Corporate", "-"],
    ["Jason Njoku", "-", "georgia.young", "Direct Sales", "Non-Commercial", "Non-Corporate", "Regular"], ["Joy Afame", "-", "georgia.young", "Direct Sales", "Non-Commercial", "Non-Corporate", "Discounted/Promotional"], ["June Infra", "JUN12345", "georgia.young", "Direct Sales", "Others", "Corporate", "-"], ["Jason Bolu", "-", "georgia.young", "Direct Sales", "Others", "Non-Corporate", "Regular"],
    ...[["Direct Sales", "Corporate", "-"], ["Direct Sales", "Non-Corporate", "Regular"], ["Direct Sales", "Non-Corporate", "Discounted/Promotional"], ["Indirect Sales", "Corporate", "-"]].map(([type, category, fares]) => [generalName({ unit: "Commercial", type, category, fares }), category === "Corporate" ? "WB12345" : "-", category === "Corporate" ? "corporate.desk" : "", type, "Commercial", category, fares])]
    .map(([name, account, mail, type, unit, category, fares], i) => ({ id: `CL-${10001 + i}`, name, account, email: mail ? `${mail}@example.com` : "-", type, unit, category, fares, updated: "2024-03-15", status: "Active",
      workflow: { options: startingOptions(type, category), mode: "semi" as const, involuntary: true, voluntary: true, retry: "automated" as const } }));

const units: Unit[] = ([["Commercial", "COM", 24, "Revenue-generating corporate accounts, oil & gas, and government trade partners.", "Active"], ["Non-Commercial", "NCOM", 32, "Staff travel, crew positioning, and other non-revenue passenger bookings.", "Active"],
    ["Trade Partners", "TRD", 32, "OTAs, GDS providers, and accredited travel agencies.", "Active"], ["Cargo", "CGO", 0, "Freight forwarders and cargo consolidation partners.", "Active"], ["Others", "OTH", 10, "Accounts pending classification or one-off charter arrangements.", "Active"]] as [string, string, number, string, Unit["status"]][])
    .map(([name, c, clients, description, status], i) => ({ id: `BU-${i + 1}`, name, code: c, clients, description, status }));

const users: User[] = ([["Jason Njoku", "michelle.rivera", "Super Admin", "Active"], ["Chinbuike Victor", "michael.mitc", "Admin", "Inactive"], ["Jason Njoku", "kenzi.lawson", "Compliance Officer", "Active"], ["Chinbuike Victor", "debra.holt", "Auditor", "Active"],
    ...["Active", "Inactive", "Active", "Active", "Active", "Active"].map((st) => ["Jason Njoku", "georgia.young", "Refund Manager", st])] as [string, string, string, User["status"]][])
    .map(([name, mail, role, status], i) => ({ id: `USR-${10001 + i}`, name, email: `${mail}@example.com`, role, status }));

const roles: Role[] = ([["Super Admin", { Users: PERMS.users, "Waiver Request": PERMS.waiver, "Policy Management": PERMS.policy, "Audit Trail": PERMS.audit, Reports: PERMS.reports }], ["Admin", { Users: PERMS.users, "Waiver Request": PERMS.waiver, "Policy Management": PERMS.policy, "Audit Trail": PERMS.audit, Reports: PERMS.reports }],
    ["Compliance Officer", { Users: ["Can View User"], "Waiver Request": PERMS.waiver, "Policy Management": PERMS.policy, "Audit Trail": PERMS.audit, Reports: PERMS.reports }],
    ["Refund Manager", { "Waiver Request": ["Can Approve Waiver", "Can Decline Waiver", "Can Review Waiver"], "Policy Management": ["Can View Policy"] }],
    ["Auditor", { "Audit Trail": PERMS.audit, Reports: PERMS.reports }]] as [string, Record<string, string[]>][]).map(([name, permissions], i) => ({ id: `ROLE-${i + 1}`, name, permissions: permissions }));

const EVERYONE = "General_Commercial_Direct Sales_Non-corporate_Regular", COMPANIES = "General_Commercial_Direct Sales_Corporate", PROMO = "General_Commercial_Direct Sales_Non-corporate_Discounted/Promotional";
const policies: Policy[] = [seedPolicy("POL-1", "Economy", "Active", "Default refund policy for economy class tickets", "Domestic", "Economy", EVERYONE), seedPolicy("POL-2", "Business Class", "Active", "Cancellation policy for business class tickets", "Domestic", "Business", COMPANIES),
    seedPolicy("POL-3", "First Class", "Active", "Enhanced refund options for first class passengers", "Domestic", "First", EVERYONE), seedPolicy("POL-4", "Holiday Season Special Policy", "Inactive", "Modified policies for holiday season bookings", "Domestic", "Economy", PROMO),
    seedPolicy("POL-5", "Economy, Shell", "Active", "Economy class policy agreed with Shell", "Domestic", "Economy", "Shell"), seedPolicy("POL-6", "Economy", "Active", "Default policy for economy class tickets on international flights", "International", "Economy", EVERYONE)];

const settings: Setting[] = [{ id: "approvals", type: "dependent", notify: true, levels: [{ name: "First Approval", approver: "Department", target: "Finance Team (finance@example.com)" }, { name: "Second Approval", approver: "User", target: "" }] }];

const templates: Template[] = ([["Booking Confirmation", "Published", 342], ["Flight Delay Notification", "Published", 342], ["Check-in Reminder", "Published", 342], ["Gate Change Alert", "Published", 342], ["Flight Cancellation", "Draft", 0]] as [string, Template["status"], number][])
    .map(([name, status, sent], i) => ({ id: `TPL-${i + 1}`, name, status, sent, updated: "2023-11-10", category: "Booking & Payment", client: "All", channels: ["Email", "SMS"], subject: "Your booking is confirmed - {{pnr}}", body: BODY,
      versions: [["2.1", "Updated check-in link"], ["2.0", "Added seat information"], ["1.0", "Initial version"]].map(([version, note]) => ({ version, note, updated: "2023-11-10", by: "admin@skygrit.com", subject: "Your booking is confirmed - {{pnr}}", body: BODY })) }));

const triggers: Trigger[] = [["Booking Confirmation", "Event: booking_confirmed", "Booking Confirmation", "Booking Confirmed"], ["Check-in Reminder", "Timing: 24 hours before departure", "Check-in Reminder", "Scheduled Time"], ["Flight Delay Alert", "Event: flight_delayed", "Flight Delay Notification", "Flight Reschedule"], ["Gate Change Notification", "Event: gate_changed", "Gate Change Alert", "Gate Change"]]
    .map(([name, event, template, by], i) => ({ id: `TRG-${i + 1}`, name, event, template, channels: ["Email", "SMS"], triggeredBy: by, active: true, last: "2 minutes ago" }));

const channels: Channel[] = [{ id: "email", name: "Email", provider: "SendGrid", fromEmail: "notifications@skygrit.com", fromName: "Skygrit Airlines", replyTo: "notifications@skygrit.com", retries: "3", interval: "5 minutes", failover: "None", rate: "100 per minute", timeout: "30 seconds", trackOpens: true, trackClicks: true, webhook: "https://api.skygrit.com/webhooks/sendgrid", events: ["Delivered", "Opened", "Clicked"] },
    { id: "sms", name: "SMS", provider: "Termii", senderId: "SKYGRIT", retries: "3", interval: "5 minutes", failover: "None", rate: "100 per minute", timeout: "30 seconds", trackOpens: false, trackClicks: true, webhook: "https://api.skygrit.com/webhooks/termii", events: ["Delivered"] }];

const deliveries: Delivery[] = seedDeliveries();

/* ------------------------------------------------------- activity and audit */

const AUDIT_USERS = ["Adese Samson", "Israel Faizul", "Yussuf Ahmed", "Hannah Pedro", "Oyebamiji Oluwasola", "Toluwani Bakare", "Jicholia Oyebola", "Justina Ogbonnaya", "Ebubechukwu Agnes", "Boluwatife Olusola", "Tolani Bayode"];
function seedAudit(): AuditEntry[] {
  const full: [string, string, string, "policy"?][] = [["Logged In", "Logged in", "05:20:45"], ["Approved", "Approved Oluaseun Ajao's Refund Request", "05:28:59"], ["Viewed Notification", "Viewed pending notification", "05:30:45"], ["Download Report", "Downloaded Account Report", "05:33:45"], ["Created user", "Created Josiah Tobi as compliance officer", "05:34:45"],
    ["Deactivated User", "Deactivated Josiah Tobi as compliance officer", "05:36:45"], ["Audit trail", "Viewed audit trail", "05:37:45"], ["Edit Policy", "Edited Policy matrix", "05:39:45", "policy"], ["Role management", "Modified Compliance Role management", "05:40:45"], ["Viewed Account", "Viewed Uche's cancellation request", "05:43:45"], ["Logged Out", "Logged out", "05:50:45"]];
  return AUDIT_USERS.flatMap((user, i) => (i ? [full[0], full[2], full[7], full[10]] : full).map(([activity, description, time, kind = "user" as const]) => ({ user, activity, description, kind, at: `2022-05-23 ${time}` })).reverse());
}

const activity: Activity[] = [["cancel", "New cancellation request", "Customer requested cancellation for booking #AC3872."], ["policy", "Refund policy updated", "Admin user modified the refund policy for economy class tickets."]].flatMap((a, i) => [0, 2, 4].map((h) => ({ kind: a[0] as Activity["kind"], title: a[1], text: a[2], hours: i + h + 1 }))).sort((a, b) => a.hours - b.hours).slice(0, 5).map(({ hours, ...a }) => ({ ...a, at: new Date(Date.now() - hours * 3600e3).toISOString() }));

/* ------------------------------------------------------ support and settings */

const support: SupportRequest[] = [
  { id: "SUP-1002", subject: "Add Kinyarwanda to our message templates", module: "Alert & Notifications", priority: "Normal", status: "In Progress", updated: "2026-12-22", details: "We would like to send flight delay messages in Kinyarwanda as well as English." },
  { id: "SUP-1001", subject: "How do I give a new officer access?", module: "User Management", priority: "Normal", status: "Completed", updated: "2026-12-15", details: "A new refund officer has joined and needs to approve requests.", reply: "Add them in User Management and assign the Refund Manager role. They can then review, approve and decline requests." },
];
const mySettings: MySettings = { id: "me", start: "Dashboard", menu: "Icons and names", approvals: true, policies: false, weekly: true };
const airlineSettings: AirlineSettings = { id: "airline", zone: "Kigali (GMT+2)", dates: "27 Dec 2026", currency: "Nigerian naira (₦)", signOut: "30 minutes" };

/* ------------------------------------------------- disrupted passengers and lists */

const passengers: Passenger[] = ([
  ["KT4821", "230-4410982210", "Aline", "Uwase", "aline.uwase@example.com", "+250780000101", "WB554", "NBO", "KGL", "2027-01-26 14:45", "Cancellation", "Economy", "Yanky"],
  ["KT4821", "230-4410982211", "Eric", "Uwase", "", "", "WB554", "NBO", "KGL", "2027-01-26 14:45", "Cancellation", "Economy", "Yanky"],
  ["MP7730", "230-5521098433", "Daniel", "Okoro", "daniel.okoro@example.com", "+2348000000102", "WB346", "KGL", "LOS", "2027-01-26 18:10", "Delay", "Business", "Bravo"],
  ["RD2095", "230-6610984477", "Sofia", "Lindqvist", "sofia.lindqvist@example.com", "+46700000103", "WB743", "LHR", "KGL", "2027-01-27 20:30", "Schedule Change", "Economy", "Mike"],
  ["HX6614", "230-7710984120", "Omar", "Haddad", "omar.haddad@example.com", "+971500000104", "WB568", "DXB", "KGL", "2027-01-27 02:15", "Missed Connection", "Economy", "X-Ray"],
  ["QB3357", "230-8810984999", "Grace", "Mukamana", "grace.mukamana@example.com", "+250780000105", "WB461", "KGL", "JNB", "2027-01-28 09:05", "Denied Boarding", "Economy", "Yanky"],
  ["VN1408", "230-9910984003", "Jean", "Nkurunziza", "jean.nkurunziza@example.com", "+250780000106", "WB601", "KGL", "KME", "2027-01-28 11:30", "Cancellation", "Economy", "Mike"],
] as string[][]).map(([pnr, ticket, first, last, email, phone, flight, from, to, departs, disruption, cabin, ticketClass], i) => ({ id: `PAX-${i + 1}`, pnr, ticket, first, last, email, phone, flight, from, to, departs, disruption, cabin, ticketClass, status: i === 5 ? "Inactive" : "Active", updated: "2026-12-27", flightType: to === "KME" ? "Domestic" : "International", clientId: ["CL-10012", "CL-10012", "CL-10004", "CL-10001", "", "CL-10006", "CL-10005"][i] }));

const lists: ListItem[] = ([
  ["Ticket Classes", CLASSES.map((c) => [c, c[0]])],
  ["Cabin Types", [["Economy", "ECONOMY"], ["Premium Economy", "PREMIUM_ECONOMY"], ["Business", "BUSINESS"], ["First", "FIRST"]]],
  ["Refund Reasons", ["Flight cancelled", "Flight delayed", "Schedule change", "Missed flight", "No show", "Personal reasons"].map((r) => [r, r.toUpperCase().replace(/ /g, "_")])],
  ["Notification Categories", ["Booking & Payment", "Disruption", "Check-in & Boarding", "Refunds & Claims"].map((c) => [c, c.toUpperCase().replace(/[^A-Z]+/g, "_")])],
] as [string, [string, string][]][]).flatMap(([list, items]) => items.map(([label, code], i) => ({ list, label, code, active: true, order: i + 1 }))).map((x, i) => ({ ...x, id: `LST-${i + 1}` }));

const data = {
  totals: { refunds: 1284, pending: 42, cancellations: 876, settled: 534000 },
  requests: seedRequests(), passengers, lists, clients, units, users, roles, policies, settings, templates, triggers, channels, deliveries, activity, support, preferences: [mySettings, airlineSettings],
  audit: { users: [currentStaff, ...AUDIT_USERS.map((name, i) => ({ name, role: i ? "Compliance Officer" : "Admin Officer" }))].map(({ name, role }) => ({ name, role })), entries: seedAudit() },
};

export const portalData = data;
