import type { Report, StatTuple } from "../data/reports";
import type { RequestRow } from "../types";
import { http, serverUser } from "./http";
import { STATES, passengers } from "./server";
import type { ApiSummary } from "./server";
import { RESULTS, deliveries, stats } from "./serverMessages";
import { all, major, stamp, words } from "./serverShared";
import type { Area } from "./serverShared";

/* Every figure in Reports is worked out here from the server's own records. Nothing is made up: a figure the server doesn't have isn't shown. */

const BLUE = "#2563eb",
  GREEN = "#15803d",
  AMBER = "#a16207",
  RED = "#d32f2f";
interface Row extends ApiSummary {
  overdue: boolean;
  pnr: string;
}
interface Sla {
  firstResponse: { targetHours: number; percent: number | null; awaiting: number };
  resolution: {
    category: string;
    targetHours: number;
    targetPercent: number | null;
    finished: number;
    percent: number | null;
    openPastTarget: number;
  }[];
  notifications: { targetMinutes: number; targetPercent: number; messages: number; percent: number | null };
}
const num = (n: number) => n.toLocaleString("en-NG");
const pct = (n: number | null | undefined) => (n == null ? "No data yet" : `${n}%`);

async function cancellations(): Promise<Report> {
  const roster = await passengers();
  const flights = [...new Set(roster.map((p) => p.flight + p.departs))].map((k) => roster.filter((p) => p.flight + p.departs === k));
  const type = (t: string) => roster.filter((p) => p.disruption === t).length;
  return {
    stats: [
      ["Disrupted Passengers", num(roster.length), "user", "blue"],
      ["On Cancelled Flights", num(type("Cancellation")), "alert", "red"],
      ["On Delayed Flights", num(type("Delay")), "clock", "yellow"],
      ["Flights Affected", num(flights.length), "plane", "blue"],
    ],
    blocks: [
      {
        kind: "table",
        title: "Disrupted Flights",
        more: "Download CSV",
        head: ["Flight No", "Route", "Departure", "Disruption", "Passengers"],
        rows: flights.map(([p, ...rest]) => [p.flight, `${p.from} → ${p.to}`, p.departs, p.disruption, num(rest.length + 1)]),
      },
    ],
  };
}

async function communication(): Promise<Report> {
  const [sent, log] = await Promise.all([stats(), deliveries()]);
  const s = sent.byStatus;
  return {
    stats: [
      ["Messages (30 Days)", num(sent.total), "message", "blue"],
      ["Sent", num(s.SENT ?? 0), "send", "green"],
      ["Failed", num(s.FAILED ?? 0), "alert", "red"],
      ["Channel Not Set Up", num(s.NOT_CONFIGURED ?? 0), "warn", "yellow"],
    ],
    blocks: [
      ...(Object.keys(sent.byChannel).length
        ? [
            {
              kind: "units" as const,
              title: "By Channel (30 Days)",
              units: Object.entries(sent.byChannel).map(([name, n]) => ({
                name: name === "SMS" ? name : name === "WHATSAPP" ? "WhatsApp" : words(name),
                items: Object.entries(n).map(([k, v]) => [RESULTS[k] ?? words(k), num(v), k === "SENT" ? GREEN : k === "FAILED" ? RED : AMBER]) as [
                  string,
                  string,
                  string,
                ][],
              })),
            },
          ]
        : []),
      {
        kind: "table",
        title: "Messages Not Delivered",
        more: "Download CSV",
        head: ["Message", "Recipient", "Channel", "Result", "Reason", "Time"],
        rows: log
          .filter((d) => ["Failed", "Not set up"].includes(d.status))
          .map((d) => [d.template, d.recipient, d.channel, d.status, d.reason || "-", d.sentAt]),
      },
    ],
  };
}

async function compliance(): Promise<Report> {
  const [sent, board] = await Promise.all([stats(), http<{ sla: Sla | null; overdueNow: number }>("/dashboard")]);
  const notices = sent.disruptionNotices,
    sla = board.sla;
  return {
    columns: 3,
    stats: [
      ["First Response on Time", pct(sla?.firstResponse.percent), "clock", "blue"],
      ["Disruption Notices on Time", pct(notices?.percentWithinTarget), "message", "green"],
      ["Overdue Requests", num(board.overdueNow), "warn", "red"],
    ],
    blocks: [
      {
        kind: "table",
        title: "Time Targets (Last 30 Days)",
        more: "Download CSV",
        head: ["Request Type", "Target", "Finished", "On Time", "Open Past Target"],
        rows: (sla?.resolution ?? []).map((r) => [
          words(r.category),
          `${r.targetHours} hours${r.targetPercent ? `, ${r.targetPercent}% of requests` : ""}`,
          num(r.finished),
          pct(r.percent),
          num(r.openPastTarget),
        ]),
      },
    ],
  };
}

/* The other tabs are all worked out from the requests. */
async function fromRequests(tab: string): Promise<Report> {
  const rows = await all<Row>("/requests");
  const own = serverUser()?.tenant.defaultCurrency ?? "NGN";
  const price = (minor: number, currency: string) => `${currency === "NGN" ? "₦" : `${currency} `}${num(major(minor))}`;
  /* Totals only add up amounts in the airline's own currency. */
  const money = (list: Row[]) =>
    price(
      list.filter((r) => (r.currency ?? own) === own).reduce((n, r) => n + (r.amountMinor ?? 0), 0),
      own,
    );
  const state = (r: Row): RequestRow["status"] => STATES[r.status] ?? "Pending";
  const of = (list: Row[], ...s: string[]) => list.filter((r) => s.includes(state(r)));
  const waiting = (list: Row[]) => of(list, "Queue", "Review", "Pending"),
    kind = (c: string) => rows.filter((r) => r.category === c);
  const table = (title: string, list: Row[]): Report["blocks"][number] => ({
    kind: "table",
    title,
    more: "Download CSV",
    head: ["Request ID", "Date", "Passenger", "Type", "Flight", "Amount", "Business Unit", "Status"],
    rows: list.map((r) => [
      r.reference,
      stamp(r.submittedAt).slice(0, 16),
      r.customerName,
      words(r.category),
      r.flightNumber,
      r.amountMinor ? price(r.amountMinor, r.currency ?? own) : "-",
      r.businessUnitName ?? "-",
      state(r),
    ]),
  });
  const counts = (label: string, list: Row[], icon: string): StatTuple[] => [
    [`Total ${label}`, num(list.length), icon, "blue"],
    ["Waiting for Approval", num(waiting(list).length), "clock", "yellow"],
    ["In Progress", num(of(list, "In Progress").length), "trend", "blue"],
    ["Approved", num(of(list, "Approved").length), "check", "green"],
    ["Declined", num(of(list, "Declined").length), "alert", "red"],
    ["Cancelled by Passenger", num(of(list, "Cancelled").length), "alert", "yellow"],
  ];
  const byUnit = (list: Row[]) =>
    [...new Set(list.map((r) => r.businessUnitName ?? "No business unit"))].map((name) => ({
      name,
      list: list.filter((r) => (r.businessUnitName ?? "No business unit") === name),
    }));
  const refunds = kind("REFUND"),
    paid = rows.filter((r) => r.status === "SUCCESSFUL" && r.amountMinor);
  const simple = (label: string, c: string, icon: string): Report => ({
    columns: 3,
    stats: counts(label, kind(c), icon),
    blocks: [table(label, kind(c))],
  });
  const tabs: Record<string, Report> = {
    Overview: {
      columns: 3,
      stats: [...counts("Requests", rows, "file"), ["Paid Out", money(paid), "naira", "green"]],
      blocks: [table("Latest Requests", rows.slice(0, 20))],
    },
    Refund: {
      stats: [
        ["Total Refund Value", money(refunds), "naira", "blue"],
        ["Waiting for Approval", num(waiting(refunds).length), "clock", "yellow"],
        ["Paid Refunds", num(of(refunds, "Approved").length), "check", "green"],
        ["Overdue", num(refunds.filter((r) => r.overdue).length), "warn", "red"],
      ],
      blocks: [
        ...(refunds.length
          ? [
              {
                kind: "units" as const,
                title: "Refunds by Business Unit",
                units: byUnit(refunds).map(({ name, list }) => ({
                  name,
                  items: [
                    [
                      "Not paid yet",
                      `${num(list.length - of(list, "Approved", "Declined", "Cancelled").length)} (${money(list.filter((r) => !["Approved", "Declined", "Cancelled"].includes(state(r))))})`,
                      AMBER,
                    ],
                    ["Paid", `${num(of(list, "Approved").length)} (${money(of(list, "Approved"))})`, GREEN],
                  ] as [string, string, string][],
                })),
              },
            ]
          : []),
        table("Refund Requests", refunds),
      ],
    },
    Settlements: {
      stats: [
        ["Total Paid Out", money(paid), "naira", "blue"],
        ["Payments", num(paid.length), "check", "green"],
        ["Approved, Not Paid Yet", money(of(rows, "In Progress")), "clock", "yellow"],
      ],
      columns: 3,
      blocks: [
        ...(paid.length
          ? [
              {
                kind: "units" as const,
                title: "Paid Out by Business Unit",
                units: byUnit(paid).map(({ name, list }) => ({
                  name,
                  items: [
                    ["Paid Out", money(list), BLUE],
                    ["Payments", num(list.length)],
                  ] as [string, string, string?][],
                })),
              },
            ]
          : []),
        table("Payments", paid),
      ],
    },
    Accommodation: simple("Accommodation Requests", "ACCOMMODATION", "bed"),
    Rebooking: simple("Rebooking Requests", "REBOOKING", "plane"),
    Reprotection: simple("Reprotection Requests", "REPROTECTION", "shield"),
  };
  return tabs[tab];
}

/* Each tab only asks the server for what it shows. */
const OTHERS: Record<string, () => Promise<Report>> = { Cancellations: cancellations, Communication: communication, Compliance: compliance };
export const reports: Record<string, Area> = { reports: { get: async ([tab]) => (OTHERS[tab] ? OTHERS[tab]() : fromRequests(tab)) } };
