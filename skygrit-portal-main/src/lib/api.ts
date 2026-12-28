import { ROWS, currentStaff, portalData, seedPolicy } from "../mockData/portalData";
import type { ListItem, Passenger, Policy, RequestDetail } from "../types";
import { upsideDown } from "./cabins";
import { policyName } from "./clientRules";

/* Front end only: everything is kept in memory and resets when the page is refreshed.
   To connect a backend, replace get, post, put and del with calls to it. The pages can stay as they are. */

type Item = { id: string } & Record<string, unknown>;
const lists = portalData as unknown as Record<string, Item[]>;
const PREFIX: Record<string, string> = { clients: "CL", units: "BU", users: "USR", roles: "ROLE", policies: "POL", templates: "TPL", triggers: "TRG", support: "SUP", passengers: "PAX", lists: "LST" };

const pad = (n: number) => String(n).padStart(2, "0");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const time = () => { const d = new Date(); return `${today()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const longTime = () => new Date().toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" });

const reply = <T,>(value: unknown): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value) as T), 150));
function find<T extends { id: string }>(list: T[], id: string): T {
  const item = list.find((x) => x.id === id);
  if (!item) throw new Error("We couldn't find that record.");
  return item;
}
const matches = (a: Passenger, b: Partial<Passenger>) => a.pnr === b.pnr && a.flight === b.flight && (a.ticket && b.ticket ? a.ticket === b.ticket : `${a.first} ${a.last}`.toLowerCase() === `${b.first} ${b.last}`.toLowerCase());
const split = (path: string) => { const [route, search = ""] = path.split("?"); return { parts: route.split("/").filter(Boolean), query: new URLSearchParams(search) }; };

function passengers(method: string, value: string) {
  const codes = ["X7B9Q2", "K4M8TR", "P2H6WN", "R9D3LC", "B5V7JX", "T8F2GK", "M3Z6YP", "H7Q4SD", "W2N9BE", "L6C5RA"];
  const v = value.trim().toLowerCase();
  return ROWS.map(([date, name, email, amount], i) => ({ pnr: codes[i], ticket: `08523456789${pad(i + 1)}`, date, name, email, phone: `+23480${i}1234567`, reference: "AC48721", ticketClass: ["Yanky", "Mike", "X-Ray"][i] ?? "Yanky", ticketType: "Individual", amount }))
    .filter((p) => (method === "Flight Number" ? v === "wb123" : method === "PNR/Ticket Number" ? p.pnr.toLowerCase() === v || p.ticket === v : p.email === v || p.phone === v));
}

/* A new name in Settings also shows on everything that already uses it. */
function rename({ list, label: old }: ListItem, name: string) {
  const to = (v: string) => (v === old ? name : v);
  if (list === "Notification Categories") portalData.templates.forEach((t) => { t.category = to(t.category); });
  if (list === "Cabin Types") portalData.passengers.forEach((p) => { p.cabin = to(p.cabin); });
  if (list === "Ticket Classes") portalData.passengers.forEach((p) => { p.ticketClass = to(p.ticketClass); });
  for (const p of portalData.policies) {
    if (list === "Ticket Classes") p.classes = p.classes.map(to);
    if (list === "Refund Reasons") p.refund = Object.fromEntries(Object.entries(p.refund).map(([k, rows]) => [to(k), rows]));
    if (list === "Cabin Types") {
      p.cabin = to(p.cabin); p.policyName = policyName(p.route, p.cabin, p.client);
      p.reprotection.upgrades.forEach((x) => { x.to = to(x.to); });
      p.reprotection.downgrades.forEach((x) => { x.to = to(x.to); });
    }
  }
}

function decide(r: RequestDetail, body: { action: "approve" | "decline" | "review"; value?: number; comment?: string }) {
  const [status, title] = ({ approve: ["Approved", "Request approved"], decline: ["Declined", "Request declined"], review: ["Review", "Sent for review"] } as const)[body.action];
  if (r.status === "Pending") portalData.totals.pending -= 1;
  r.status = status;
  r.history.push({ title, by: currentStaff.name, note: body.comment, at: longTime() });
  if (body.action === "approve") {
    if (body.value) r.refundValue = body.value;
    r.verification = { ...(r.verification ?? { verifier: currentStaff.name, comment: "Successfully verified", at: time() }), approver: currentStaff.name, approverComment: body.comment || "Approved", approvedAt: time() };
  }
  return r;
}

export const api = {
  get: async <T,>(path: string): Promise<T> => {
    const { parts: [area, id], query } = split(path);
    if (area === "dashboard") return reply({ totals: portalData.totals, pending: portalData.requests.filter((r) => r.status === "Pending").slice(0, 5), activity: portalData.activity });
    /* Sample links: any token works, except "expired" or none at all. */
    if (area === "auth") return reply({ valid: !["none", "expired"].includes(id), email: "a*****@example.com" });
    if (area === "notify") return reply(passengers(query.get("method") ?? "", query.get("value") ?? ""));
    return reply(id ? find(lists[area], id) : lists[area]);
  },

  post: async <T,>(path: string, body: object): Promise<T> => {
    const { parts: [area, id, action] } = split(path);
    if (area === "requests") {
      const r = find(portalData.requests, id);
      if (action === "process") {
        r.status = "Processing";
        r.processing = { ...(body as { handler: string; reference: string; note: string }), by: currentStaff.name, at: longTime() };
        r.history.push({ title: "Processing started", by: currentStaff.name, note: `Arranged by: ${r.processing.handler}`, at: longTime() });
      } else if (action === "complete") {
        const { outcome, arranged, note } = body as { outcome: "Completed" | "Failed"; arranged?: Record<string, string>; note?: string };
        r.status = outcome; r.arranged = arranged; r.failure = note;
        r.history.push({ title: outcome === "Completed" ? "Request completed" : "Request couldn't be completed", by: currentStaff.name, note, at: longTime() });
      } else if (action === "messages") r.messages.push({ from: "staff", text: (body as { text: string }).text, at: longTime() });
      else decide(r, body as Parameters<typeof decide>[1]);
      return reply(r);
    }
    if (area === "notify") {
      const { recipients, channels, template } = body as { recipients: { email: string; phone: string }[]; channels: string[]; template?: string };
      for (const p of recipients) for (const channel of channels) portalData.deliveries.unshift({ id: crypto.randomUUID(), template: template ?? "Instant Notification", recipient: channel === "Email" ? p.email : p.phone, channel, status: "Pending", sentAt: time(), deliveredAt: "-" });
      return reply({ queued: recipients.length * channels.length });
    }
    if (area === "auth") return reply({ ok: true });
    if (area === "passengers") {
      /* A passenger already on the list for the same flight is updated instead of added twice. */
      let added = 0, updated = 0;
      const list = portalData.passengers;
      for (const p of (body as { passengers: Omit<Passenger, "id" | "status" | "updated">[] }).passengers) {
        const known = list.find((x) => matches(x, p));
        if (known) { Object.assign(known, p, { updated: today() }); updated++; }
        else { list.unshift({ ...p, id: `PAX-${crypto.randomUUID()}`, status: "Active", updated: today() }); added++; }
      }
      return reply({ added, updated });
    }
    if (area === "lists" && id === "order") {
      /* ids run from the first place to the last. The server refuses an order that turns a saved upgrade or downgrade upside down. */
      const { ids } = body as { ids: string[] };
      const next = ids.map((x, i) => ({ ...portalData.lists.find((l) => l.id === x)!, order: i + 1 }));
      const hit = next[0]?.list === "Cabin Types" ? upsideDown(portalData.policies, next) : [];
      if (hit.length) throw new Error(`This order would turn an upgrade into a downgrade, or the other way round, in ${hit.map((p) => p.id).join(", ")}. Remove that upgrade or downgrade in Policy Management first.`);
      for (const x of next) portalData.lists.find((l) => l.id === x.id)!.order = x.order;
      return reply(portalData.lists);
    }
    const fields = body as Record<string, string>;
    const defaults: Record<string, object> = {
      clients: { status: "Active", workflow: { options: ["Refund"], mode: "semi", involuntary: true, voluntary: true, retry: "manual" } },
      units: { status: "Active", clients: 0 },
      users: { status: "Active" },
      policies: area === "policies" ? seedPolicy("", fields.name, "Active", fields.description, fields.route, fields.cabin, fields.client, portalData.lists.filter((x) => x.list === "Ticket Classes" && x.active).sort((a, b) => a.order - b.order).map((x) => x.label)) : {},
      templates: { sent: 0, versions: [{ version: "1.0", note: "Initial version", updated: today(), by: "admin@skygrit.com", subject: fields.subject, body: fields.body }] },
      support: { status: "Pending" },
      triggers: { active: true, last: "Never" },
    };
    const next = Math.max(0, ...lists[area].map((x) => Number(x.id.split("-")[1]))) + 1;
    if (area === "policies") Object.assign((defaults.policies as Policy).reprotection, { upgrades: [], downgrades: [] });
    const item = { ...defaults[area], ...body, id: `${PREFIX[area]}-${next}`, updated: today() };
    if (["clients", "users", "support"].includes(area)) lists[area].unshift(item); else lists[area].push(item);
    return reply(item);
  },

  put: async <T,>(path: string, body: object): Promise<T> => {
    const { parts: [area, id] } = split(path);
    const item = find(lists[area], id);
    const { note, ...changes } = body as Record<string, unknown>;
    if (area === "lists" && typeof changes.label === "string") rename(item as unknown as ListItem, changes.label);
    if (area === "templates" && changes.body !== undefined && (changes.body !== item.body || changes.subject !== item.subject)) {
      const versions = item.versions as { version: string }[];
      changes.versions = [{ version: (Number(versions[0].version) + 0.1).toFixed(1), note: note ?? "Edited template", updated: today(), by: "admin@skygrit.com", subject: changes.subject, body: changes.body }, ...versions];
    }
    return reply(Object.assign(item, structuredClone(changes), { updated: today() }));
  },

  del: async (path: string) => {
    const { parts: [area, id] } = split(path);
    lists[area].splice(lists[area].findIndex((x) => x.id === id), 1);
    return reply({ ok: true });
  },
};
