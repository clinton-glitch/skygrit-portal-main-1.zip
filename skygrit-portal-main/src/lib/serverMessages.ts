import type { Channel, Delivery, Passenger, Template, Trigger } from "../types";
import { http } from "./http";
import { passengers, toClient } from "./server";
import type { ApiClient } from "./server";
import { all, flip, number, send, stamp, words } from "./serverShared";
import type { Area } from "./serverShared";

/* Message templates, trigger rules, the delivery log, channel settings and Instant Notification. */

const CHANNELS: Record<string, string> = { EMAIL: "Email", SMS: "SMS", WHATSAPP: "WhatsApp" };
const channelNames = (list: string[]) => list.map((c) => CHANNELS[c] ?? c);
const channelCodes = (list: string[]) => list.map((c) => flip(CHANNELS)[c]);
const clientList = async () => (await all<ApiClient>("/clients")).map(toClient);

/* ---- Templates */
interface Usage {
  total: number;
  sent: number;
  failed: number;
  notConfigured: number;
  queued: number;
}
interface ApiTemplate {
  id: number;
  name: string;
  category: string | null;
  clientId: number | null;
  channels: string[];
  subject: string | null;
  body: string;
  status: "DRAFT" | "PUBLISHED" | "INACTIVE";
  version: number;
  updatedAt: string;
  usage: Usage | null;
  versions: { version: number; publishedAt: string; publishedBy: string }[] | null;
}
const STATUS = { DRAFT: "Draft", PUBLISHED: "Published", INACTIVE: "Inactive" } as const;
const toTemplate = (t: ApiTemplate, client?: string): Template => ({
  id: `TPL-${t.id}`,
  name: t.name,
  status: STATUS[t.status],
  sent: t.usage?.sent ?? 0,
  usage: t.usage ?? undefined,
  updated: stamp(t.updatedAt).slice(0, 10),
  category: t.category ?? "",
  client: t.clientId ? (client ?? `CL-${t.clientId}`) : "All",
  channels: channelNames(t.channels),
  subject: t.subject ?? "",
  body: t.body,
  versions: [],
});
/* The list doesn't show client names, so a client is its ID there. */
const templates = async () => (await all<ApiTemplate>("/notifications/templates")).map((t) => toTemplate(t));
/* named adds the client's name. The edit form already has every client, so it doesn't need it. */
async function template(id: string, named = true): Promise<Template> {
  const t = await http<ApiTemplate>(`/notifications/templates/${number(id)}`);
  const client = named && t.clientId ? await http<ApiClient>(`/clients/${t.clientId}`).catch(() => null) : null;
  /* The ten newest versions. The wording of one is only asked for when it is restored. */
  const versions = (t.versions ?? [])
    .slice(0, 10)
    .map((v) => ({ version: String(v.version), note: "Published", updated: stamp(v.publishedAt).slice(0, 16), by: v.publishedBy }));
  return { ...toTemplate(t, client?.clientName), versions };
}
async function templateBody(t: Pick<Template, "name" | "category" | "client" | "channels" | "subject" | "body">, publish: boolean) {
  const known = /^CL-\d+$/.test(t.client);
  const client = t.client && t.client !== "All" && !known ? (await clientList()).find((c) => c.name === t.client) : undefined;
  return {
    name: t.name.trim(),
    category: t.category || null,
    clientId: known ? Number(number(t.client)) : client ? Number(number(client.id)) : null,
    channels: channelCodes(t.channels),
    subject: t.channels.includes("Email") ? t.subject : null,
    body: t.body,
    publish,
  };
}

/* ---- Trigger rules */
interface ApiRule {
  id: number;
  name: string;
  type: "EVENT" | "TIME";
  event: string;
  eventLabel: string;
  hoursBeforeDeparture: number | null;
  templateId: number;
  templateName: string | null;
  templateReady: boolean;
  clientId: number | null;
  channels: string[];
  active: boolean;
  lastTriggeredAt: string | null;
}
const toTrigger = (r: ApiRule): Trigger => ({
  id: `TRG-${r.id}`,
  name: r.name,
  event: r.type === "TIME" ? `Timing: ${r.hoursBeforeDeparture} hours before departure` : `Event: ${r.eventLabel}`,
  template: r.templateName ?? "Template deleted",
  channels: channelNames(r.channels),
  triggeredBy: r.type === "TIME" ? "Scheduled Time" : r.eventLabel,
  active: r.active,
  last: r.lastTriggeredAt ? stamp(r.lastTriggeredAt).slice(0, 16) : "Never",
  code: r.type === "TIME" ? null : r.event,
  hours: r.hoursBeforeDeparture,
  ready: r.templateReady,
});
interface TriggerBody {
  name: string;
  template: string;
  channels: string[];
  code: string | null;
  hours: number | null;
  active?: boolean;
}
async function ruleBody(t: TriggerBody, active: boolean) {
  const found = (await all<ApiTemplate>("/notifications/templates")).find((x) => x.name === t.template);
  if (!found) throw new Error("Please choose a template.");
  /* A template made for one client can only be used for that client. */
  return {
    name: t.name.trim(),
    type: t.code ? "EVENT" : "TIME",
    event: t.code,
    hoursBeforeDeparture: t.hours,
    templateId: found.id,
    clientId: found.clientId,
    channels: channelCodes(t.channels),
    active,
  };
}
const rules = () => http<ApiRule[]>("/notifications/triggers");

/* ---- Delivery log */
interface ApiDelivery {
  id: number;
  channel: string;
  recipient: string;
  messageType: string;
  status: string;
  error: string | null;
  templateId: number | null;
  createdAt: string;
}
export interface Stats {
  total: number;
  byStatus: Record<string, number>;
  byChannel: Record<string, Record<string, number>>;
  disruptionNotices: { targetMinutes: number; targetPercent: number; messages: number; percentWithinTarget: number | null; notSent: number } | null;
}
export const RESULTS: Record<string, string> = {
  QUEUED: "Pending",
  SENT: "Sent",
  FAILED: "Failed",
  NOT_CONFIGURED: "Not set up",
  OPTED_OUT: "Opted out",
};
const lastDays = (days: number) => `from=${new Date(Date.now() - days * 86_400_000).toISOString()}`;
export const stats = (period = lastDays(30)) => http<Stats>(`/notifications/deliveries/stats?${period}`);
/* The newest 300 attempts, in a period such as "from=2026-12-01T00:00:00Z" when one is given. */
export async function deliveries(period = ""): Promise<Delivery[]> {
  const page = (n: number) => http<{ content: ApiDelivery[]; totalPages: number }>(`/notifications/deliveries?${period && `${period}&`}size=100&page=${n}`);
  const [first, names] = await Promise.all([page(0), all<ApiTemplate>("/notifications/templates").catch(() => [])]);
  const more = await Promise.all(Array.from({ length: Math.min(2, first.totalPages - 1) }, (_, i) => page(i + 1)));
  return [first, ...more]
    .flatMap((p) => p.content)
    .map((d) => ({
      id: `DLV-${d.id}`,
      template: names.find((t) => t.id === d.templateId)?.name ?? (d.messageType === "INSTANT" ? "Instant Notification" : words(d.messageType)),
      recipient: d.recipient,
      channel: CHANNELS[d.channel] ?? d.channel,
      status: RESULTS[d.status] ?? words(d.status),
      sentAt: stamp(d.createdAt),
      reason: d.error ?? "",
    }));
}

/* ---- Channel settings */
interface ApiChannel {
  provider: string | null;
  channel: "EMAIL" | "SMS";
  apiClientId: string | null;
  apiKey: string | null;
  sender: string | null;
  senderName: string | null;
  replyToMail: string | null;
  maxRetriesDigit: number | null;
  retryIntervalInMinutes: number | null;
  rateLimitPerMinutes: number | null;
  timeoutInSeconds: number | null;
  webHookEventSubscribe: string[] | null;
  webHookUrl: string | null;
  webSecret: string | null;
  active: boolean;
  smtpHost: string | null;
  smtpPort: number | null;
}
const PROVIDERS: Record<string, string> = { SMTP: "SMTP", SENDGRID: "SendGrid" };
const minutes = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;
async function channels(): Promise<Channel[]> {
  const [saved, day] = await Promise.all([http<ApiChannel[]>("/channel-setting/all"), stats(lastDays(1)).catch(() => null)]);
  return (["EMAIL", "SMS"] as const).map((code) => {
    const c = saved.find((x) => x.channel === code),
      n = day?.byChannel[code] ?? {};
    return {
      id: code.toLowerCase(),
      name: CHANNELS[code],
      exists: !!c,
      active: !!c?.active,
      provider: c?.provider ? (PROVIDERS[c.provider.toUpperCase()] ?? c.provider) : "",
      fromEmail: code === "EMAIL" ? (c?.sender ?? "") : undefined,
      fromName: code === "EMAIL" ? (c?.senderName ?? "") : undefined,
      replyTo: code === "EMAIL" ? (c?.replyToMail ?? "") : undefined,
      senderId: code === "SMS" ? (c?.sender ?? "") : undefined,
      hasKey: !!c?.apiKey,
      hasSecret: !!c?.webSecret,
      account: c?.apiClientId ?? "",
      host: c?.smtpHost ?? "",
      port: c?.smtpPort ? String(c.smtpPort) : "",
      retries: String(c ? (c.maxRetriesDigit ?? 0) : 3),
      interval: minutes(c ? (c.retryIntervalInMinutes ?? 0) : 5),
      rate: `${c ? (c.rateLimitPerMinutes ?? 0) : 100} per minute`,
      timeout: `${c ? (c.timeoutInSeconds ?? 0) : 30} seconds`,
      webhook: c?.webHookUrl ?? "",
      events: (c?.webHookEventSubscribe ?? []).map(words),
      today: { sent: n.SENT ?? 0, failed: n.FAILED ?? 0, notSetUp: n.NOT_CONFIGURED ?? 0, waiting: n.QUEUED ?? 0 },
    };
  });
}
async function saveChannel(id: string, change: Partial<Channel>) {
  const now = (await channels()).find((c) => c.id === id)!,
    c = { ...now, ...change },
    digits = (t: string) => Number.parseInt(t) || 0;
  await http(
    "/channel-setting",
    send(now.exists ? "PUT" : "POST", {
      channel: id.toUpperCase(),
      provider: flip(PROVIDERS)[c.provider] ?? c.provider,
      sender: id === "email" ? c.fromEmail : c.senderId,
      senderName: c.fromName ?? null,
      replyToMail: c.replyTo ?? null,
      apiClientId: c.account || null,
      ...(c.key ? { apiKey: c.key } : {}),
      ...(c.secret ? { webSecret: c.secret } : {}),
      smtpHost: c.host || null,
      smtpPort: c.port ? digits(c.port) : null,
      maxRetriesDigit: digits(c.retries),
      retryIntervalInMinutes: digits(c.interval),
      rateLimitPerMinutes: digits(c.rate),
      timeoutInSeconds: digits(c.timeout),
      webHookUrl: c.webhook || null,
      webHookEventSubscribe: c.events.map((e) => e.toUpperCase()),
      ...(now.exists ? { active: c.active } : {}),
    }),
  );
  return (await channels()).find((x) => x.id === id);
}

/* ---- Instant Notification. Spaces, dashes and capital letters don't matter in a search. */
async function find(method: string, value: string) {
  const plain = (t: string) => t.toLowerCase().replace(/[\s-]/g, ""),
    v = plain(value);
  /* 0788 123 456 and +250 788 123 456 are the same phone: without the leading zeros, one ends with the other. */
  const phone = (t: string) => t.replace(/\D/g, "").replace(/^0+/, ""),
    typed = phone(value);
  const samePhone = (p: string) => typed.length >= 7 && p.length >= 7 && (p.endsWith(typed) || typed.endsWith(p));
  return (await passengers()).filter(
    (p) =>
      p.status === "Active" &&
      (method === "Flight Number"
        ? plain(p.flight) === v
        : method === "PNR/Ticket Number"
          ? plain(p.pnr) === v || (!!p.ticket && plain(p.ticket) === v)
          : value.includes("@")
            ? p.email.toLowerCase() === value.trim().toLowerCase()
            : samePhone(phone(p.phone))),
  );
}
async function sendNow({ recipients, channels, subject, body }: { recipients: Passenger[]; channels: string[]; subject: string; body: string }) {
  if (!channels.length) throw new Error("Please choose at least one channel.");
  const flights = [...new Set(recipients.map((p) => p.flight))];
  const message = { subject: channels.includes("Email") ? subject : null, body, channels: channelCodes(channels) };
  let queued = 0;
  /* The server takes one flight at a time, so a later flight can fail after an earlier one was sent. */
  for (const [i, flightNumber] of flights.entries()) {
    const passengerIds = recipients.filter((p) => p.flight === flightNumber).map((p) => p.id);
    try {
      queued += (await http<{ recipients: number }>("/notifications/instant", send("POST", { flightNumber, passengerIds, ...message }))).recipients;
    } catch (e) {
      if (!i) throw e;
      throw new Error(
        `Flight ${flights.slice(0, i).join(", ")} got the message. Flight ${flights.slice(i).join(", ")} didn't: ${(e as Error).message} Go back and choose only the passengers who missed it.`,
        { cause: e },
      );
    }
  }
  return { queued };
}

export const messages: Record<string, Area> = {
  templates: {
    get: ([id, view]) => (id ? template(id, view !== "edit") : templates()),
    post: async (_, body: Template) =>
      toTemplate(await http<ApiTemplate>("/notifications/templates", send("POST", await templateBody(body, body.status === "Published")))),
    /* restore is the number of an earlier version whose wording comes back. */
    put: async ([id], { restore, ...body }: Partial<Template> & { restore?: string }) => {
      const at = `/notifications/templates/${number(id)}`,
        now = toTemplate(await http<ApiTemplate>(at));
      const old = restore ? await http<{ subject: string | null; body: string }>(`${at}/versions/${restore}`) : null;
      const next = { ...now, ...body, ...(old ? { subject: old.subject ?? "", body: old.body } : {}) };
      await http(at, send("PUT", await templateBody(next, next.status === "Published")));
      return template(id, !!restore);
    },
    del: ([id]) => http(`/notifications/templates/${number(id)}`, send("DELETE")),
  },
  triggers: {
    get: async ([id]) =>
      id === "events"
        ? (await http<{ event: string; label: string; type: string }[]>("/notifications/triggers/events")).filter((e) => e.type === "EVENT")
        : (await rules()).map(toTrigger),
    post: async (_, body: TriggerBody) => toTrigger(await http<ApiRule>("/notifications/triggers", send("POST", await ruleBody(body, true)))),
    put: async ([id], body: Partial<TriggerBody>) => {
      const at = `/notifications/triggers/${number(id)}`;
      if (body.template === undefined) return toTrigger(await http<ApiRule>(`${at}/status`, send("PATCH", { active: body.active })));
      const now = await http<ApiRule>(at);
      return toTrigger(await http<ApiRule>(at, send("PUT", await ruleBody(body as TriggerBody, now.active))));
    },
    del: ([id]) => http(`/notifications/triggers/${number(id)}`, send("DELETE")),
  },
  deliveries: { get: async ([id]) => (id === "stats" ? stats() : deliveries()) },
  channels: {
    get: async ([id]) => {
      const list = await channels();
      return id ? list.find((c) => c.id === id) : list;
    },
    put: ([id], body: Partial<Channel>) => saveChannel(id, body),
  },
  notify: {
    get: (_, query) => find(query.get("method") ?? "", query.get("value") ?? ""),
    post: (_, body: Parameters<typeof sendNow>[0]) => sendNow(body),
  },
};
