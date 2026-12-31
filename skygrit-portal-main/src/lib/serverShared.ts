import type { ListItem } from "../types";
import { http, serverUser } from "./http";

/* Pieces shared by the files that connect the pages to the Skygrit server. */

export const send = (method: string, body?: unknown): RequestInit => ({ method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
export const flip = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
export const words = (code?: string | null) =>
  (code ?? "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/(^| )[a-z]/g, (c) => c.toUpperCase());

/* The server sends lists in pages of up to 100. */
interface Page<T> {
  content: T[];
  totalPages: number;
}
export async function all<T>(path: string): Promise<T[]> {
  const page = (n: number) => http<Page<T>>(`${path}${path.includes("?") ? "&" : "?"}size=100&page=${n}`);
  const first = await page(0),
    rows = [...first.content];
  for (let n = 1; n < first.totalPages; n += 5)
    rows.push(...(await Promise.all(Array.from({ length: Math.min(5, first.totalPages - n) }, (_, i) => page(n + i)))).flatMap((p) => p.content));
  return rows;
}

/* ---- Times. The server uses UTC and the portal shows the airline's own time. */
const zone = () => serverUser()?.tenant.timezone ?? "UTC";
export const stamp = (at: string | number) => new Date(at).toLocaleString("sv-SE", { timeZone: zone() }); // 2027-01-26 14:45:00
export const long = (at: string) => new Date(at).toLocaleString("en-US", { timeZone: zone(), dateStyle: "long", timeStyle: "short" });
export function utc(local: string) {
  const asUtc = Date.parse(`${local.slice(0, 16).replace(" ", "T")}Z`);
  return new Date(asUtc - (Date.parse(`${stamp(asUtc).replace(" ", "T")}Z`) - asUtc)).toISOString();
}

/* ---- Money. The server counts in kobo or cents. */
export const major = (minor?: number | null) => (minor ?? 0) / 100;
export const minor = (n: number) => Math.round(n * 100);
export const cash = (n?: number | null) => (n == null ? "" : `₦${major(n).toLocaleString("en-NG")}`);

/* ---- Lists in Settings */
export interface ApiItem {
  id: number;
  code: string;
  label: string;
  description: string | null;
  displayOrder: number;
  active: boolean;
}
export const LISTS: Record<string, string> = {
  "ticket-classes": "Ticket Classes",
  "cabin-types": "Cabin Types",
  "refund-reasons": "Refund Reasons",
  "notification-categories": "Notification Categories",
};
type Listed = ListItem & { raw: ApiItem };
let held: Record<string, { at: number; items: Promise<Listed[]> }> = {};
/* One list by its name. It is kept for a minute, because several parts of a page can need the same one. */
export function list(name: string, fresh = false) {
  if (fresh || !held[name] || Date.now() - held[name].at > 60_000) {
    const slug = flip(LISTS)[name];
    const items = http<ApiItem[]>(`/lists/${slug}`).then((rows) =>
      rows.map((raw, i): Listed => ({ id: `${slug}~${raw.id}`, list: name, label: raw.label, code: raw.code, active: raw.active, order: i + 1, raw })),
    );
    held[name] = { at: Date.now(), items };
    items.catch(() => {
      delete held[name];
    });
  }
  return held[name].items;
}
export const lists = async () => (await Promise.all(Object.values(LISTS).map((name) => list(name, true)))).flat();
export const labels = async (name: string) => {
  const items = await list(name);
  return (code?: string | null) => (code ? (items.find((x) => x.code === code)?.label ?? words(code)) : "");
};
export const codes = async (name: string) => {
  const items = await list(name);
  return (label: string) => items.find((x) => x.label === label)?.code ?? "";
};
export const place = (id: string) => `/lists/${id.replace("~", "/")}`;
export const saveItem = (x: Listed, change: object) =>
  http(place(x.id), send("PUT", { label: x.label, description: x.raw.description, displayOrder: x.raw.displayOrder, ...change }));

/* After a change, the next page that needs the lists asks for them again. */
export const forgetLists = () => {
  held = {};
};

/* A record's number without its prefix: CL-7 is 7 on the server. */
export const number = (id: string) => id.replace(/^\D+-/, "");
export const onOff = (s: string) => (s === "ACTIVE" ? "Active" : "Inactive") as "Active" | "Inactive";
/* What each area of the portal can do. The parts are the path after the area: /users/USR-1 gives ["USR-1"]. */
export interface Area {
  get?: (parts: string[], query: URLSearchParams) => Promise<unknown>;
  post?: (parts: string[], body: never) => Promise<unknown>;
  put?: (parts: string[], body: never) => Promise<unknown>;
  del?: (parts: string[]) => Promise<unknown>;
}
