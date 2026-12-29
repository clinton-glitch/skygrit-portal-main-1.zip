import { careRules } from "../data/careRules";
import { POLICY_CATEGORIES } from "../data/policyMatrix";
import type { Policy } from "../types";
import { ANY_CABIN, GENERAL, ROUTES, clientScope, policyName } from "./clientRules";
import { DISRUPTIONS } from "./csv";
import { ApiError, http } from "./http";
import { flat, isFlat, rateNumber } from "./rate";
import { all, codes, labels, list, major, minor, number, send, stamp } from "./serverShared";
import type { Area } from "./serverShared";

/* One server policy covers a cabin and a client, and holds separate rules for domestic, international and regional flights.
   The portal shows each flight type as its own policy, so its ID here is the server's ID, "~" and the flight type. */

interface Header {
  policyId: string;
  name: string;
  description: string | null;
  cabinType: string | null;
  clientId: number | null;
  clientName: string | null;
  salesChannel: string | null;
  disruptionType: string | null;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "INACTIVE";
  effectiveFrom: string | null;
  effectiveTo: string | null;
  updatedAt: string;
}
interface Eligible {
  ticketClass: string;
  ticketSales: string[] | null;
  refundTicketType: string[] | null;
  tripType: string[] | null;
  passengerType: string[] | null;
  ticketType: string[] | null;
  waiver: boolean | null;
}
interface Rule {
  reason: string;
  ticketClass: string;
  refundTimelineDays: number | null;
  minHoursBeforeFlight: number | null;
  maxHoursBeforeFlight: number | null;
  baseFarePercent: number | null;
  taxPercent: number | null;
  fuelSurchargePercent: number | null;
  airportServiceFeesPercent: number | null;
  ancillaryPercent: number | null;
  penaltyType: "FLAT" | "PERCENTAGE";
  penaltyPercent: number | null;
  penaltyAmountMinor: number | null;
}
interface Amount {
  ticketClass: string;
  band2To3Minor: number;
  band3To4Minor: number;
  band4To6Minor: number;
  band6PlusMinor: number;
  compensationType?: string;
}
interface Pay {
  appliesWhen: string[] | null;
  excludedWhen: string[] | null;
  requirements: string[] | null;
  amounts: Amount[] | null;
}
interface Rules {
  eligibility: Eligible[] | null;
  refundRules: Rule[] | null;
  compensation: Pay | null;
}

/* A policy for one named client always comes first, then one for a kind of client, then one for all clients. */
const PRIORITY = { one: 100, kind: 50, all: 0 } as const;
const STATUS = { DRAFT: "Draft", ACTIVE: "Active", INACTIVE: "Inactive" } as const;
/* The name kept on the server has no flight type, because one server policy covers all three. */
const serverName = (cabin: string, client: string) => [cabin, client].join("_");
const split = (id: string) => {
  const [policyId, route] = id.split("~");
  return { policyId, route: ROUTES.find((r) => r.toUpperCase() === route) ?? ROUTES[0] };
};
const at = (id: string) => `/policies/${encodeURIComponent(split(id).policyId)}`;

/* ---- Who a policy covers. Each row in the matrix is one of these words on the server. */
type Column = Exclude<keyof Eligible, "ticketClass" | "waiver">;
const WORDS: Record<string, [Column, string]> = {
  "Direct sale from airline": ["ticketSales", "DIRECT"],
  "Indirect sales (OTAs, GDS, Agencies)": ["ticketSales", "INDIRECT"],
  Refundable: ["refundTicketType", "REFUNDABLE"],
  "One-Way": ["tripType", "One_way"],
  "Round-trip": ["tripType", "Round_trip"],
  "Multi-city": ["tripType", "Multi_city"],
  Adult: ["passengerType", "ADULT"],
  Child: ["passengerType", "CHILD"],
  Infant: ["passengerType", "INFANT"],
  Group: ["ticketType", "GROUP"],
  Individual: ["ticketType", "INDIVIDUAL"],
};
/* An empty list means any, except that agent sales and non-refundable tickets only count when they are listed. */
function covers(row: Eligible | undefined, label: string) {
  if (label === "Waiver") return !!row?.waiver;
  const [column, word] = WORDS[label],
    given = row?.[column] ?? [];
  return given.length ? given.includes(word) : word !== "INDIRECT";
}

/* ---- How soon a refund is paid */
const DAYS: Record<string, number> = { Instant: 0, "Next day": 1, "3 days": 3, "7 days": 7, "14 days": 14, "30 days": 30 };
const timeline = (days: number | null | undefined) => Object.keys(DAYS).find((k) => DAYS[k] === (days ?? 0)) ?? `${days} days`;
const FARES: [string, "baseFarePercent" | "taxPercent" | "fuelSurchargePercent" | "airportServiceFeesPercent" | "ancillaryPercent"][] = [
  ["Base Fare", "baseFarePercent"],
  ["Taxes & Govt. Fees", "taxPercent"],
  ["Fuel Surcharge", "fuelSurchargePercent"],
  ["Airport Service Fees", "airportServiceFeesPercent"],
  ["Ancillary (seat + bag)", "ancillaryPercent"],
];
const MIN = "Minimum Hours Before Flight",
  MAX = "Maximum Hours Before Flight";

/* ---- Delay compensation */
const BANDS: [string, "band2To3Minor" | "band3To4Minor" | "band4To6Minor" | "band6PlusMinor"][] = [
  ["2 - 3 hours", "band2To3Minor"],
  ["3 - 4 hours", "band3To4Minor"],
  ["4 - 6 hours", "band4To6Minor"],
  ["6+ hours", "band6PlusMinor"],
];
const CAUSES: Record<string, string> = {
  TECHNICAL: "Technical",
  OPERATIONAL: "Operational",
  CREW: "Crew Related",
  OVERBOOKING: "Overbooking",
  WEATHER: "Weather",
  FORCE_MAJEURE: "Force Majeure",
  SECURITY: "Security Threats",
  AIR_TRAFFIC_CONTROL: "Air Traffic Control",
  PASSENGER_HEALTH: "Passenger Health",
};
const NEEDS: Record<string, string> = {
  CHECKED_IN: "Passenger checked in",
  AT_GATE_ON_TIME: "At gate on time",
  VALID_DOCUMENTS: "Valid travel documents",
};
const OURS = ["TECHNICAL", "OPERATIONAL", "CREW", "OVERBOOKING"];
const codeOf = (from: Record<string, string>, label: string) => Object.keys(from).find((k) => from[k] === label)!;

async function classesOf(rules: Rules) {
  const items = await list("Ticket Classes");
  const used = new Set(
    [...(rules.eligibility ?? []), ...(rules.refundRules ?? []), ...(rules.compensation?.amounts ?? [])].map((r) => r.ticketClass),
  );
  /* Every class that can be chosen now, plus any this policy already uses. */
  return items.filter((x) => x.active || used.has(x.code));
}

async function toPolicy(h: Header, route: string, rules?: Rules): Promise<Policy> {
  /* The list of policies doesn't show ticket classes. */
  const classes = rules ? await classesOf(rules) : [],
    cabin = h.cabinType ? (await labels("Cabin Types"))(h.cabinType) : ANY_CABIN,
    client = h.clientName ?? GENERAL;
  const row = (c: string) => rules?.eligibility?.find((r) => r.ticketClass === c),
    pay = rules?.compensation;
  const refund: Policy["refund"] = {};
  for (const reason of new Set((rules?.refundRules ?? []).map((r) => r.reason))) {
    const rule = classes.map((c) => rules!.refundRules!.find((r) => r.reason === reason && r.ticketClass === c.code));
    refund[reason] = [
      { label: "Refund Timeline", values: rule.map((r) => timeline(r?.refundTimelineDays)) },
      { label: MIN, values: rule.map((r) => String(r?.minHoursBeforeFlight ?? 0)) },
      { label: MAX, values: rule.map((r) => String(r?.maxHoursBeforeFlight ?? 0)) },
      ...FARES.map(([label, key]) => ({ label, values: rule.map((r) => `${r?.[key] ?? 0}%`) })),
      {
        label: "Penalty Fee",
        values: rule.map((r) => (r?.penaltyType === "FLAT" ? flat(major(r.penaltyAmountMinor)) : `${r?.penaltyPercent ?? 0}%`)),
      },
    ];
  }
  const applies = pay?.appliesWhen ?? [],
    excluded = pay?.excludedWhen ?? [];
  return {
    id: `${h.policyId}~${route.toUpperCase()}`,
    name: policyName(route, cabin, client),
    status: STATUS[h.status],
    summary: h.description ?? "",
    description: h.description ?? "",
    updated: stamp(h.updatedAt).slice(0, 10),
    route,
    cabin,
    client,
    priority: h.priority,
    disruption: h.disruptionType ? (DISRUPTIONS[h.disruptionType] ?? h.disruptionType) : undefined,
    classes: classes.map((c) => c.label),
    matrix: Object.entries(POLICY_CATEGORIES).map(([category, subs]) => ({
      category,
      rows: subs.map((label) => ({ label, values: classes.map((c) => covers(row(c.code), label)) })),
    })),
    refund,
    reprotection: { inbound: [], outbound: [], upgrades: [], downgrades: [] },
    care: careRules(route),
    compensation: {
      rows: BANDS.map(([label, key]) => ({
        label,
        values: classes.map((c) => flat(major(pay?.amounts?.find((a) => a.ticketClass === c.code)?.[key]))),
      })),
      /* No causes listed means any cause that isn't excluded. */
      applies: Object.fromEntries(
        [...new Set([...OURS, ...applies])].map((c) => [CAUSES[c], applies.length ? applies.includes(c) : !excluded.includes(c)]),
      ),
      excluded: Object.fromEntries(
        [...new Set([...Object.keys(CAUSES).filter((c) => !OURS.includes(c)), ...excluded])].map((c) => [CAUSES[c], excluded.includes(c)]),
      ),
      requirements: Object.fromEntries(Object.entries(NEEDS).map(([c, label]) => [label, !!pay?.requirements?.includes(c)])),
    },
  };
}

/* ---- Back to the server's words, with a clear message for anything it can't store yet */
function toEligible(p: Policy, code: (c: string) => string, before: Rules): Eligible[] {
  return p.classes.map((name, i) => {
    const old = before.eligibility?.find((r) => r.ticketClass === code(name));
    const out: Eligible = {
      ticketClass: code(name),
      ticketSales: [],
      refundTicketType: [],
      tripType: [],
      passengerType: [],
      ticketType: [],
      waiver: false,
    };
    for (const { category, rows } of p.matrix) {
      const on = rows.filter((r) => r.values[i]).map((r) => r.label);
      if (category === "Waiver") {
        out.waiver = on.length > 0;
        continue;
      }
      if (category === "Refund Ticket Type") {
        /* Ticked keeps what was there, so a policy that covers both kinds isn't cut down by an unrelated change. */
        out.refundTicketType = on.length
          ? old?.refundTicketType?.includes("REFUNDABLE")
            ? old.refundTicketType
            : ["REFUNDABLE"]
          : ["NON_REFUNDABLE"];
        continue;
      }
      if (!on.length) throw new Error(`Policy Matrix: tick at least one choice under ${category} for ${name}.`);
      out[WORDS[on[0]][0]] = on.map((l) => WORDS[l][1]);
    }
    return out;
  });
}
function toRules(p: Policy, code: (c: string) => string, before: Rules): Rule[] {
  const rules = Object.entries(p.refund).flatMap(([reason, rows]) =>
    p.classes.map((name, i): Rule => {
      const value = (label: string) => rows.find((r) => r.label === label)?.values[i] ?? "",
        where = `Refund, ${reason}, ${name}`;
      const percent = (label: string) => {
        const v = value(label);
        if (isFlat(v)) throw new Error(`${where}: ${label} must be a percentage for now. The server only takes a flat amount for the Penalty Fee.`);
        return rateNumber(v) || 0;
      };
      const hours = (label: string) => {
        const v = value(label).trim(),
          n = Number(v || 0);
        if (!Number.isInteger(n) || n < 0 || n > 8760) throw new Error(`${where}: ${label} must be a whole number of hours.`);
        return n;
      };
      const when = value("Refund Timeline"),
        days = DAYS[when] ?? Number.parseInt(when);
      if (when === "Hourly" || Number.isNaN(days))
        throw new Error(`${where}: the server can't store "${when}" yet. Please choose Instant or Next day.`);
      const penalty = value("Penalty Fee"),
        fixed = isFlat(penalty),
        min = hours(MIN),
        max = hours(MAX);
      if (max && min > max) throw new Error(`${where}: the minimum hours can't be more than the maximum.`);
      return {
        reason,
        ticketClass: code(name),
        refundTimelineDays: days,
        minHoursBeforeFlight: min,
        maxHoursBeforeFlight: max,
        ...(Object.fromEntries(FARES.map(([label, key]) => [key, percent(label)])) as Record<(typeof FARES)[number][1], number>),
        penaltyType: fixed ? "FLAT" : "PERCENTAGE",
        penaltyPercent: fixed ? null : rateNumber(penalty) || 0,
        penaltyAmountMinor: fixed ? minor(rateNumber(penalty) || 0) : null,
      };
    }),
  );
  /* A class with nothing filled in has no refund, so it gets no rule unless it already had one. */
  const had = (r: Rule) => before.refundRules?.some((x) => x.reason === r.reason && x.ticketClass === r.ticketClass);
  const kept = rules.filter((r) => had(r) || FARES.some(([, key]) => r[key]));
  const empty = Object.keys(p.refund).find((reason) => !kept.some((r) => r.reason === reason));
  if (empty) throw new Error(`Refund, ${empty}: set what is refunded for at least one ticket class.`);
  return kept;
}
function toPay(p: Policy, code: (c: string) => string, before: Rules): Pay {
  const amounts = p.classes
    .map((name, i): Amount => {
      const bands = Object.fromEntries(
        BANDS.map(([label, key]) => {
          const v = p.compensation.rows.find((r) => r.label === label)?.values[i] ?? "",
            n = rateNumber(v) || 0;
          if (n && !isFlat(v))
            throw new Error(`Compensation, ${label}, ${name}: please use a flat amount. The server doesn't take a percentage here yet.`);
          return [key, minor(n)];
        }),
      ) as Record<(typeof BANDS)[number][1], number>;
      return {
        ticketClass: code(name),
        ...bands,
        compensationType: before.compensation?.amounts?.find((a) => a.ticketClass === code(name))?.compensationType ?? "CASH",
      };
    })
    .filter((a) => BANDS.some(([, key]) => a[key]));
  const on = (group: Record<string, boolean>, from: Record<string, string>) =>
    Object.keys(group)
      .filter((k) => group[k])
      .map((k) => codeOf(from, k));
  const applies = on(p.compensation.applies, CAUSES),
    excluded = on(p.compensation.excluded, CAUSES);
  if (amounts.length && !applies.length) throw new Error("Compensation: tick at least one cause under Compensation Applies When.");
  const both = applies.find((c) => excluded.includes(c));
  if (both) throw new Error(`Compensation: ${CAUSES[both]} can't both apply and be excluded.`);
  /* No list means any cause. It stays that way unless staff untick one. */
  const any = !before.compensation?.appliesWhen?.length && OURS.every((c) => applies.includes(c) || excluded.includes(c));
  return { appliesWhen: any ? [] : applies, excludedWhen: excluded, requirements: on(p.compensation.requirements, NEEDS), amounts };
}

const load = async (id: string) => {
  const { route } = split(id);
  const [h, rules] = await Promise.all([http<Header>(at(id)), http<Rules>(`${at(id)}/matrix/${route.toUpperCase()}`)]);
  return { h, rules, route };
};
const header = (h: Header, change: Partial<Header> = {}) => {
  const { name, description, cabinType, clientId, salesChannel, disruptionType, priority, effectiveFrom, effectiveTo } = { ...h, ...change };
  return { name, description, cabinType, clientId, salesChannel, disruptionType, priority, effectiveFrom, effectiveTo };
};

type Change = Partial<Policy> & { clientId?: string };
const TAKEN = "There is already a policy for this cabin and client. Open it and choose the flight type at the top.";

/* What the policy covers. Its name is always made from the cabin and client. null means nothing changed. */
async function toHeader(now: Policy, body: Change): Promise<Partial<Header> | null> {
  const { cabin = now.cabin, client = now.client, description = now.description } = body;
  const change: Partial<Header> = {};
  if (description !== now.description) change.description = description;
  if (cabin !== now.cabin) change.cabinType = (await codes("Cabin Types"))(cabin);
  if (client !== now.client) {
    if (!body.clientId) throw new Error("That client couldn't be found. Please refresh the page and choose it again.");
    change.clientId = Number(number(body.clientId));
    change.priority = PRIORITY[clientScope(client)];
  }
  return Object.keys(change).length ? { ...change, name: serverName(cabin, client) } : null;
}

async function save(id: string, body: Change) {
  const { h, rules, route } = await load(id);
  const now = await toPolicy(h, route, rules),
    next = { ...now, ...body };
  if (body.reprotection && JSON.stringify(body.reprotection) !== JSON.stringify(now.reprotection))
    throw new Error("Reprotection rates can't be saved yet. The server has no place for them.");
  if (body.care && JSON.stringify(body.care) !== JSON.stringify(now.care))
    throw new Error("Accommodation rules can't be saved yet. The server has no place for them.");
  const code = await codes("Ticket Classes"),
    to = `${at(id)}/matrix/${route.toUpperCase()}`;
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  /* Everything is worked out first, so a mistake in one part doesn't leave another part half saved. Only what changed is sent. */
  const sameClasses = same(next.classes, now.classes);
  const eligibility = body.matrix && !(sameClasses && same(next.matrix, now.matrix)) ? toEligible(next, code, rules) : null;
  const refund = body.refund && !(sameClasses && same(next.refund, now.refund)) ? toRules(next, code, rules) : null;
  const pay = body.compensation && !(sameClasses && same(next.compensation, now.compensation)) ? toPay(next, code, rules) : null;
  const change = await toHeader(now, body);
  if (change)
    try {
      await http(at(id), send("PUT", header(h, change)));
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) throw new Error(TAKEN, { cause: e });
      throw e;
    }
  if (eligibility) await http(`${to}/eligibility`, send("PUT", { rows: eligibility }));
  if (refund) await http(`${to}/refund-rules`, send("PUT", { rows: refund }));
  if (pay) await http(`${to}/compensation`, send("PUT", pay));
  if (body.status && body.status !== now.status) await http(`${at(id)}/status`, send("PATCH", { status: body.status.toUpperCase() }));
  const after = await load(id);
  return toPolicy(after.h, route, after.rules);
}

/* The cabins where an active policy pays this client's passengers something. null means every cabin, and an empty list none. */
export async function paidCabins(clientId: number | null): Promise<Record<"refund" | "compensation", string[] | null>> {
  const active = (await all<Header>("/policies")).filter((h) => h.status === "ACTIVE" && (h.clientId === null || h.clientId === clientId));
  const cabin = await labels("Cabin Types");
  const paying = await Promise.all(
    active.map(async (h) => {
      const rules = await Promise.all(ROUTES.map((r) => http<Rules>(`/policies/${encodeURIComponent(h.policyId)}/matrix/${r.toUpperCase()}`)));
      return {
        cabin: h.cabinType,
        refund: rules.some((r) => r.refundRules?.some((x) => FARES.some(([, key]) => x[key]))),
        compensation: rules.some((r) => r.compensation?.amounts?.some((x) => BANDS.some(([, key]) => x[key]))),
      };
    }),
  );
  const cabins = (kind: "refund" | "compensation") => {
    const found = paying.filter((p) => p[kind]).map((p) => p.cabin);
    return found.includes(null) ? null : [...new Set(found)].map(cabin);
  };
  return { refund: cabins("refund"), compensation: cabins("compensation") };
}

export const policies: Record<string, Area> = {
  policies: {
    get: async ([id]) => {
      if (id) {
        const { h, rules, route } = await load(id);
        return toPolicy(h, route, rules);
      }
      const headers = await all<Header>("/policies");
      return await Promise.all(headers.flatMap((h) => ROUTES.map((route) => toPolicy(h, route))));
    },
    post: async (_, body: { route: string; cabin: string; client: string; clientId?: string; description: string }) => {
      const { route, cabin, client, clientId, description } = body;
      const cabinType = (await codes("Cabin Types"))(cabin);
      try {
        const h = await http<Header>(
          "/policies",
          send("POST", {
            name: serverName(cabin, client),
            description,
            cabinType,
            clientId: clientId ? Number(number(clientId)) : null,
            priority: PRIORITY[clientScope(client)],
          }),
        );
        return await toPolicy(h, route);
      } catch (e) {
        if (e instanceof ApiError && e.status === 409)
          throw new Error(TAKEN, { cause: e });
        throw e;
      }
    },
    put: ([id], body: Change) => save(id, body),
  },
};
