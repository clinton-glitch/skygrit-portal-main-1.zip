import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Check as Tick, CircleAlert, CircleCheck, CircleMinus, Download, EllipsisVertical, Info as InfoIcon, Pencil, Plus, Trash2 } from "lucide-react";
import CabinChanges from "../components/CabinChanges";
import Rate from "../components/Rate";
import { useToast } from "../components/toast";
import { Button, ButtonLink, Card, Check, Chip, Confirm, FormError, Info, Loading, Menu, MenuItem, Modal, ModalActions, PageHeader, PlainSelect, SearchBox, Select, Tabs, TextArea } from "../components/ui";
import { PARTNERS } from "../data/partners";
import { POLICY_CATEGORIES } from "../data/policyMatrix";
import { CARE_TYPES } from "../data/careRules";
import { api } from "../lib/api";
import { checkCabins } from "../lib/cabins";
import { ANY_CABIN, ROUTES, clientScope, isGeneral, policyName, policyRef } from "../lib/clientRules";
import { downloadCsv } from "../lib/format";
import { SYMBOL, checkRate } from "../lib/rate";
import { slug, useTab } from "../lib/tabs";
import { useData } from "../lib/useData";
import { useList } from "../lib/useList";
import { useSave } from "../lib/useSave";
import type { Client, ListItem, Policy } from "../types";

const VIEWS = ["Policy Matrix", "Refund", "Reprotection", "Compensation", "Accommodation"];
const TIMELINES = ["Instant", "Hourly", "Next day", "3 days", "7 days", "14 days", "30 days"];
/* These refund rows hold a time, not a rate. */
const isTime = (label: string) => /^(Refund Timeline|Minimum|Maximum)/.test(label);
const box = "h-9 w-full min-w-20 rounded-md border border-[#d9dde1] bg-white px-2.5 focus:border-brand focus:outline-none";
const Rule = ({ children }: { children: ReactNode }) => <p className="flex gap-2.5 rounded-lg bg-brand-soft px-4 py-3 text-[13px] leading-5 text-ink-2"><InfoIcon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /><span>{children}</span></p>;
const PRIORITY = { one: "Highest (one client)", kind: "Middle (one kind of client)", all: "Lowest (general)" };
const CLIENT_HINT = { one: "Highest priority. It is always used before any other policy.", kind: "Middle priority. A policy for one named client is used first." };
const swap = <T,>(list: T[], i: number, v: T) => list.map((x, j) => (j === i ? v : x));

const Grid = ({ head, children }: { head: ReactNode[]; children: ReactNode }) => (
  <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr className="border-b border-line">{head.map((h, i) => <th key={i} className="px-3 py-3.5 font-medium first:pl-5">{h}</th>)}</tr></thead><tbody className="[&_td]:px-3 [&_td]:py-2 [&_td:first-child]:pl-5 [&_tr]:border-b [&_tr]:border-line/70 [&_tr:last-child]:border-0">{children}</tbody></table></div>
);

function Matrix({ p, set, editing, setEditing }: { p: Policy; set: (p: Policy) => void; editing: boolean; setEditing: (v: boolean) => void }) {
  const [modal, setModal] = useState<"class" | "sub" | null>(null);
  const { active: classes } = useList("Ticket Classes", modal === "class");
  const [dropClass, setDropClass] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const close = () => { setModal(null); setName(""); setCategory(""); setError(""); };

  const addClass = (e: FormEvent) => {
    e.preventDefault();
    if (p.classes.some((c) => c.toLowerCase() === name.trim().toLowerCase())) return setError("That ticket class is already in the matrix.");
    set({ ...p, classes: [...p.classes, name.trim()], matrix: p.matrix.map((c) => ({ ...c, rows: c.rows.map((r) => ({ ...r, values: [...r.values, false] })) })), refund: Object.fromEntries(Object.entries(p.refund).map(([k, rows]) => [k, rows.map((r) => ({ ...r, values: [...r.values, isTime(r.label) ? r.values[r.values.length - 1] : "0%"] }))])), compensation: { ...p.compensation, rows: p.compensation.rows.map((r) => ({ ...r, values: [...r.values, `${SYMBOL}0`] })) } });
    close();
  };
  const removeClass = async () => {
    const i = dropClass!;
    const cut = <T extends { values: unknown[] }>(r: T): T => ({ ...r, values: r.values.filter((_, j) => j !== i) });
    set({ ...p, classes: p.classes.filter((_, j) => j !== i), matrix: p.matrix.map((c) => ({ ...c, rows: c.rows.map(cut) })), refund: Object.fromEntries(Object.entries(p.refund).map(([k, rows]) => [k, rows.map(cut)])), compensation: { ...p.compensation, rows: p.compensation.rows.map(cut) } });
    setDropClass(null);
  };
  /* Sub-categories are predefined, so staff choose one the matrix doesn't have yet. */
  const subs = POLICY_CATEGORIES[category] ?? [];
  const taken = p.matrix.find((c) => c.category === category)?.rows.map((r) => r.label) ?? [];
  const full = !!category && subs.every((s) => taken.includes(s));
  const addSub = (e: FormEvent) => {
    e.preventDefault();
    const order = (r: { label: string }) => subs.indexOf(r.label);
    set({ ...p, matrix: p.matrix.map((c) => (c.category === category ? { ...c, rows: [...c.rows, { label: name, values: p.classes.map(() => false) }].sort((a, b) => order(a) - order(b)) } : c)) });
    close();
  };

  return (
    <div className="rounded-xl border border-line bg-[#fafbfc] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{editing ? "Cancellation & Refund Policy Matrix" : "Eligibility Conditions"}</h3>
        {editing ? <div className="flex flex-wrap gap-2"><Button size="sm" look="blue" onClick={() => setModal("class")}><Plus className="size-4" aria-hidden />Add Ticket Class</Button><Button size="sm" className="border-[#9bd9b1]! text-[#0f7a37]!" onClick={() => setModal("sub")}><Plus className="size-4" aria-hidden />Add Sub-Category</Button><Button size="sm" onClick={() => downloadCsv("policy-matrix-template", ["Category", "Sub-Category", ...p.classes], p.matrix.flatMap((c) => c.rows.map((r) => [c.category, r.label, ...r.values.map((v) => (v ? "Yes" : "No"))])))}><Download className="size-4" aria-hidden />Download Template</Button></div>
          : <Button size="sm" look="blue" onClick={() => setEditing(true)}><Pencil className="size-4" aria-hidden />Edit</Button>}
      </div>
      <div className="rounded-lg border border-line bg-white">
        <Grid head={["Category", "Sub-Categories", ...p.classes.map((c, i) => <span key={c} className="flex items-center gap-2 whitespace-nowrap">{c}{editing && p.classes.length > 1 && <button type="button" aria-label={`Remove ticket class ${c}`} onClick={() => setDropClass(i)} className="text-[#8a9196] hover:text-[#d32f2f] focus-visible:text-[#d32f2f]"><CircleMinus className="size-4" /></button>}</span>)]}>
          {p.matrix.flatMap((c, ci) => c.rows.map((r, ri) => (
            <tr key={c.category + r.label} className="group hover:bg-brand-soft">
              {ri === 0 && <td rowSpan={c.rows.length} className="min-w-40 bg-white align-middle font-medium">{c.category}</td>}
              <td className="min-w-56 pl-3!"><span className="flex items-center justify-between gap-2">{r.label}{editing && c.rows.length > 1 && <button type="button" aria-label={`Remove ${r.label}`} onClick={() => set({ ...p, matrix: swap(p.matrix, ci, { ...c, rows: c.rows.filter((_, j) => j !== ri) }) })} className="text-[#d32f2f] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"><CircleMinus className="size-4" /></button>}</span></td>
              {r.values.map((v, vi) => <td key={vi}>{!editing ? <span role="img" aria-label={v ? "Yes" : "No"} className={`grid size-[18px] place-items-center rounded border ${v ? "border-brand bg-brand text-white" : "border-[#aab1b6] bg-white"}`}>{v && <Tick className="size-3.5" strokeWidth={3} aria-hidden />}</span> : <input type="checkbox" aria-label={`${r.label}, ${p.classes[vi]}`} checked={v} onChange={(e) => set({ ...p, matrix: swap(p.matrix, ci, { ...c, rows: swap(c.rows, ri, { ...r, values: swap(r.values, vi, e.target.checked) }) }) })} className="size-[18px] accent-brand" />}</td>)}
            </tr>)))}
        </Grid>
      </div>
      {editing && <p className="mt-3 text-[13px] text-muted">Point at a row to remove it</p>}
      <p className="mt-3 text-[13px] text-muted">Unticked Refundable means non-refundable tickets. They get what the Refund tab sets.</p>
      {modal === "class" && <Modal title="Add Ticket Class" onClose={close}><form onSubmit={addClass}><Select label="Ticket Class" placeholder="Select ticket class" required options={classes} taken={p.classes} value={name} onChange={(e) => setName(e.target.value)} hint={classes.every((c) => p.classes.includes(c)) ? "All of your ticket classes are already in the matrix. Add new ones in Settings, Lists." : "This will be a column in the policy matrix. The choices come from Settings, Lists."} /><FormError>{error}</FormError><ModalActions onCancel={close}><Button type="submit" look="primary" size="lg" disabled={!name}>Add Ticket Class</Button></ModalActions></form></Modal>}
      {modal === "sub" && <Modal title="Add Sub-Category" onClose={close}><form onSubmit={addSub} className="space-y-5"><Select label="Category" placeholder="Select category" required options={p.matrix.map((c) => c.category)} value={category} onChange={(e) => { setCategory(e.target.value); setName(""); }} /><Select label="Sub-Category Name" placeholder={category ? "Select sub-category" : "Select a category first"} required disabled={!category} options={subs} taken={taken} value={name} onChange={(e) => setName(e.target.value)} hint={full ? "All of these are already in the matrix." : "This will be added to the selected category"} /><ModalActions onCancel={close}><Button type="submit" look="primary" size="lg" disabled={!name}>Add Sub-Category</Button></ModalActions></form></Modal>}
      {dropClass !== null && <Confirm title="Remove Ticket Class" text={`Are you sure you want to remove the ticket class ${p.classes[dropClass].toUpperCase()} from ${p.name}? Its refund and compensation values go with it.`} action="Remove" onClose={() => setDropClass(null)} onConfirm={removeClass} />}
    </div>
  );
}

function Refund({ p, set }: { p: Policy; set: (p: Policy) => void }) {
  const { all: list } = useList("Refund Reasons");
  /* Every reason that can be chosen now, plus any this policy already uses. */
  const reasons = list ? [...list.filter((x) => x.active || p.refund[x.label]).map((x) => x.label), ...Object.keys(p.refund).filter((k) => !list.some((x) => x.label === k))] : Object.keys(p.refund);
  const [reason, setReason] = useTab(reasons, `/policies/${p.id}/refund`);
  const rows = p.refund[reason] ?? [];
  const known = list?.find((x) => x.label === reason);
  /* A new reason starts at nothing refunded, so staff decide what it pays. */
  const start = () => set({ ...p, refund: { ...p.refund, [reason]: ["Refund Timeline", "Minimum Hours Before Flight", "Maximum Hours Before Flight", ...FEES.slice(0, 5), "Penalty Fee"].map((label) => ({ label, values: p.classes.map(() => (label === "Refund Timeline" ? "7 days" : isTime(label) ? "0" : "0%")) })) } });
  const put = (i: number, j: number, v: string) => set({ ...p, refund: { ...p.refund, [reason]: swap(rows, i, { ...rows[i], values: swap(rows[i].values, j, v) }) } });
  return (
    <div className="rounded-xl border border-line bg-[#fafbfc]"><h3 className="px-5 pt-4 text-xl font-medium">Refund Policy</h3><p className="px-5 pt-1 text-[13px] text-muted">Set each charge as a percentage of what was paid (%). The penalty can also be a flat amount ({SYMBOL}). 0 hours means no limit.</p><Tabs small items={reasons} value={reason} onChange={setReason} />
      {known?.code === "FLIGHT_CANCELLED" && <div className="mx-4 mt-4"><Rule>There is no eligibility check for this reason. The system only confirms that the airline cancelled the flight.</Rule></div>}
      {known && !known.active && <div className="mx-4 mt-4"><Rule>This reason is switched off in Settings, so passengers can't choose it.</Rule></div>}
      {!rows.length ? <div className="m-4 rounded-lg bg-white px-6 py-10 text-center"><p className="font-semibold">No refund set for this reason</p><p className="mx-auto mt-1 mb-5 max-w-md text-muted">Passengers on this policy won't see "{reason}" until you set what it pays.</p><Button size="sm" look="blue" onClick={start}><Plus className="size-4" aria-hidden />Set Refund</Button></div> : <div className="m-4 rounded-lg bg-white"><Grid head={["Sub-Categories", ...p.classes]}>{rows.map((r, i) => <tr key={r.label}><td className="min-w-48 font-medium">{r.label}</td>{r.values.map((v, j) => <td key={j}>{r.label === "Refund Timeline" ? <PlainSelect aria-label={`${r.label}, ${p.classes[j]}`} className="h-9! min-w-24 px-2.5! pr-8!" options={[...new Set([...TIMELINES, v])]} value={v} onChange={(e) => put(i, j, e.target.value)} /> : isTime(r.label) ? <input aria-label={`${r.label}, ${p.classes[j]}`} className={box} value={v} onChange={(e) => put(i, j, e.target.value)} /> : <Rate label={`${r.label}, ${p.classes[j]}`} value={v} onChange={(x) => put(i, j, x)} />}</td>)}</tr>)}</Grid></div>}
    </div>
  );
}

/* MC is the marketing carrier that sold the ticket. OC is the operating carrier that flies the passenger. */
const DIRECTIONS = [
  { key: "inbound", title: "Inbound Request", add: "Add Inbound", who: "Requesting Airline (MC)", text: "Requests coming to us from other airlines. We fly their passengers, and this is the percentage or flat amount we receive for each charge." },
  { key: "outbound", title: "Outbound Request", add: "Add Outbound", who: "Receiving Airline (OC)", text: "Requests from us to other airlines in the network. They fly our passengers, and this is the percentage or flat amount they receive for each charge." },
] as const;

const FEES = ["Base Fare", "Taxes & Govt. Fees", "Fuel Surcharge", "Airport Service Fees", "Ancillary (seat + bag)", "Minimum Hour To Flight", "Maximum Hour To Flight"];

/* Checks both tables before saving. The first five values are rates, the last two are hours. */
function checkReprotection(all: Policy["reprotection"], cabin: string): Policy["reprotection"] {
  const tidy = (rows: Policy["reprotection"]["inbound"], title: string) => rows.map((r) => {
    if (!r.partner) throw new Error(`${title}: please choose an airline for the new row, or remove it.`);
    const where = `${title}, ${r.partner}`;
    const rates = r.values.slice(0, 5).map((v, i) => checkRate(v, `${where}, ${FEES[i]}`));
    const hours = r.values.slice(5).map((v) => (v.trim() ? Number(v) : NaN));
    if (!hours.every((n) => n >= 0)) throw new Error(`${where}: please enter the minimum and maximum hours to flight.`);
    if (hours[0] > hours[1]) throw new Error(`${where}: the minimum hours can't be more than the maximum.`);
    return { ...r, values: [...rates, ...hours.map(String)] };
  });
  return { inbound: tidy(all.inbound, "Inbound Request"), outbound: tidy(all.outbound, "Outbound Request"), ...checkCabins(all, cabin) };
}

/* Every rate in the policy must be a real percentage or amount before it is saved. */
function checkRates(body: Partial<Policy>, classes: string[], cabin: string): Partial<Policy> {
  const tidy = (rows: { label: string; values: string[] }[], where: string) => rows.map((r) => (isTime(r.label) ? r : { ...r, values: r.values.map((v, i) => checkRate(v, `${where}, ${r.label}, ${classes[i]}`)) }));
  return {
    ...body,
    ...(body.refund && { refund: Object.fromEntries(Object.entries(body.refund).map(([reason, rows]) => [reason, tidy(rows, `Refund, ${reason}`)])) }),
    ...(body.reprotection && { reprotection: checkReprotection(body.reprotection, cabin) }),
    ...(body.compensation && { compensation: { ...body.compensation, rows: tidy(body.compensation.rows, "Compensation") } }),
  };
}

function Reprotection({ p, set }: { p: Policy; set: (p: Policy) => void }) {
  const [added, setAdded] = useState("");
  return (
    <div className="space-y-6"><Rule>These rates can't be saved yet. The server has no place for them.</Rule>{DIRECTIONS.map(({ key, title, add, who, text }) => {
      const rows = p.reprotection[key];
      const setRows = (next: typeof rows) => set({ ...p, reprotection: { ...p.reprotection, [key]: next } });
      const put = (i: number, patch: Partial<(typeof rows)[0]>) => setRows(swap(rows, i, { ...rows[i], ...patch }));
      const name = (r: (typeof rows)[0]) => r.partner || "new airline";
      return (
        <section key={key} aria-label={title} className="rounded-xl border border-line bg-[#fafbfc] pb-3"><div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3"><div className="min-w-0 flex-1 basis-64"><h3 className="text-xl font-medium">{title}</h3><p className="mt-1 text-[13px] text-muted">{text}</p></div>
            <Button size="sm" look="blue" disabled={rows.length >= PARTNERS.length} onClick={() => { setAdded(`${key}-${rows.length}`); setRows([...rows, { partner: "", values: FEES.map(() => ""), status: "Pending" }]); }}><Plus className="size-4" aria-hidden />{add}</Button></div>
          <Grid head={[who, ...FEES, "Status"]}>{rows.map((r, i) => <tr key={i}><td><span className="flex items-center gap-1"><PlainSelect autoFocus={added === `${key}-${i}`} aria-label={`${title}, airline ${i + 1}`} className="h-9! min-w-36 px-2.5! pr-8!" box="flex-1" placeholder="Select airline" options={PARTNERS} taken={rows.filter((_, k) => k !== i).map((x) => x.partner)} value={r.partner} onChange={(e) => put(i, { partner: e.target.value })} /><button type="button" aria-label={`Remove ${name(r)} from ${title}`} onClick={() => { setAdded(""); setRows(rows.filter((_, k) => k !== i)); }} className="grid size-9 shrink-0 place-items-center rounded-lg text-[#8a9196] hover:bg-[#ffe1e1] hover:text-[#d32f2f]"><Trash2 className="size-4" aria-hidden /></button></span></td>{r.values.map((v, j) => <td key={j}>{j < 5 ? <Rate label={`${title}, ${FEES[j]}, ${name(r)}`} value={v} onChange={(x) => put(i, { values: swap(r.values, j, x) })} /> : <input aria-label={`${title}, ${FEES[j]}, ${name(r)}`} placeholder="0" className={box} value={v} onChange={(e) => put(i, { values: swap(r.values, j, e.target.value) })} />}</td>)}<td><PlainSelect aria-label={`${title}, status, ${name(r)}`} className="h-9! min-w-32 px-2.5! pr-8!" options={["Approved", "Pending", "Declined"]} value={r.status} onChange={(e) => put(i, { status: e.target.value })} /></td></tr>)}</Grid>
          {rows.length > 0 && <p className="px-5 pt-3 text-[13px] text-muted 2xl:hidden">Scroll the table sideways for hours to flight and status</p>}
          {rows.length === 0 && <p className="py-8 text-center text-muted">No airlines yet. Choose {add} to set one up.</p>}
          {key === "outbound" && p.cabin !== ANY_CABIN && <CabinChanges cabin={p.cabin} value={p.reprotection} onChange={(next) => set({ ...p, reprotection: { ...p.reprotection, ...next } })} />}
        </section>
      );
    })}</div>
  );
}

function Compensation({ p, set }: { p: Policy; set: (p: Policy) => void }) {
  const c = p.compensation;
  const group = (title: string, icon: ReactNode, key: "applies" | "excluded" | "requirements", row?: boolean) => (
    <fieldset className="rounded-lg border border-line bg-white p-5"><legend className="sr-only">{title}</legend><p aria-hidden className="mb-4 flex items-center gap-3 text-base font-medium">{icon}{title}</p><div className={row ? "flex flex-wrap gap-x-16 gap-y-3" : "space-y-3"}>{Object.entries(c[key]).map(([k, v]) => <div key={k}><Check label={k} checked={v} onChange={(on) => set({ ...p, compensation: { ...c, [key]: { ...c[key], [k]: on } } })} /></div>)}</div></fieldset>
  );
  return (
    <div className="rounded-xl border border-line bg-[#fafbfc] p-4 sm:p-5"><h3 className="mb-3 text-xl font-medium">Delay Compensation Matrix</h3>
      <p className="mb-4 text-[13px] text-muted">Set each value as a flat amount ({SYMBOL}).</p>
      <Grid head={["Sub-Categories", ...p.classes]}>{c.rows.map((r, i) => <tr key={r.label}><td className="min-w-32">{r.label}</td>{r.values.map((v, j) => <td key={j}><Rate label={`${r.label}, ${p.classes[j]}`} value={v} onChange={(x) => set({ ...p, compensation: { ...c, rows: swap(c.rows, i, { ...r, values: swap(r.values, j, x) }) } })} /></td>)}</tr>)}</Grid>
      <div className="mt-6 grid gap-5 md:grid-cols-2">{group("Compensation Applies When", <CircleCheck className="size-5 text-[#15803d]" />, "applies")}{group("Compensation Excluded When", <CircleAlert className="size-5 text-[#d32f2f]" />, "excluded")}<div className="md:col-span-2">{group("Passenger Requirements", <InfoIcon className="size-5 text-[#2f80ed]" />, "requirements", true)}</div></div>
    </div>
  );
}

function Accommodation({ p, set }: { p: Policy; set: (p: Policy) => void }) {
  const put = (i: number, patch: Partial<Policy["care"][0]>) => set({ ...p, care: swap(p.care, i, { ...p.care[i], ...patch }) });
  return (
    <div className="rounded-xl border border-line bg-[#fafbfc] p-4 sm:p-5"><h3 className="text-xl font-medium">Accommodation & Care</h3><p className="mt-1 mb-4 text-[13px] text-muted">What passengers get while they wait, and when it starts</p><div className="mb-4"><Rule>These are example rules. They can't be saved yet, because the server has no place for them.</Rule></div>
      <div className="rounded-lg border border-line bg-white"><Grid head={["Situation", "Starts After", ...CARE_TYPES]}>{p.care.map((r, i) => <tr key={r.label}><td className="min-w-44 font-medium">{r.label}</td><td><input aria-label={`${r.label}, starts after`} className={`${box} min-w-28!`} value={r.after} onChange={(e) => put(i, { after: e.target.value })} /></td>{r.values.map((v, j) => <td key={j}><input type="checkbox" aria-label={`${CARE_TYPES[j]}, ${r.label}`} checked={v} onChange={(e) => put(i, { values: swap(r.values, j, e.target.checked) })} className="size-[18px] accent-brand" /></td>)}</tr>)}</Grid></div>
    </div>
  );
}

/* What the policy covers. One policy on the server holds all three flight types, so these apply to each of them. */
function Details({ p, set, saved, clients }: { p: Policy; set: (p: Policy) => void; saved: Policy; clients: string[] }) {
  const { active: cabins } = useList("Cabin Types");
  /* The saved choice stays in each list, even if it can no longer be chosen for a new policy. */
  const keep = (list: string[], now: string) => [...new Set([now, ...list])];
  return (
    <div className="space-y-5">
      <Rule>The cabin type, client, description and status apply to Domestic, International and Regional flights. The rules below are only for {p.route} flights.</Rule>
      <dl className="grid gap-6 sm:grid-cols-2"><Info label="Policy ID">{policyRef(p.id)}</Info><Info label="Policy Name (created for you)">{policyName(p.route, p.cabin, p.client)}</Info></dl>
      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Cabin Type" required autoFocus options={keep(cabins, saved.cabin)} value={p.cabin} onChange={(e) => set({ ...p, cabin: e.target.value })} />
        <Select label="Status" required options={saved.status === "Draft" ? ["Draft", "Active"] : ["Active", "Inactive"]} value={p.status} onChange={(e) => set({ ...p, status: e.target.value as Policy["status"] })} />
      </div>
      <Select label="Client" required options={keep(clients, saved.client)} value={p.client} onChange={(e) => set({ ...p, client: e.target.value })} hint={`Priority: ${PRIORITY[clientScope(p.client)]}`} />
      <TextArea label="Description" required maxLength={500} value={p.description} onChange={(e) => set({ ...p, description: e.target.value })} />
    </div>
  );
}

function Editor({ policy, onSaved }: { policy: Policy; onSaved: (p: Policy, m: string) => void }) {
  const [p, set] = useState(policy);
  const [view, setView] = useTab(VIEWS, `/policies/${policy.id}`);
  const [editing, setEditing] = useState(false);
  const { data: clients } = useData<Client[]>("/clients", editing);
  const names = [...new Set((clients ?? []).map((c) => c.name))].sort((a, b) => Number(isGeneral(b)) - Number(isGeneral(a)));
  const { busy, error, save } = useSave();
  const dirty = JSON.stringify(p) !== JSON.stringify(policy);
  const props = { p, set };
  const put = (body: Partial<Policy>, m: string) => save(async () => {
    if (body.description !== undefined && body.description !== policy.description && !body.description.trim()) throw new Error("Please enter a description.");
    const clientId = body.client && body.client !== policy.client ? clients?.find((c) => c.name === body.client)?.id : undefined;
    const next = await api.put<Policy>(`/policies/${p.id}`, { ...checkRates(body, p.classes, p.cabin), clientId });
    setEditing(false);
    onSaved(next, m);
  });
  return (
    <Card className="min-w-0">
      <div className="flex h-14 items-center justify-between border-b border-line px-6"><h2 className="font-semibold">Policy Details</h2>
        <Menu label="Policy actions" trigger={<span className="block rounded p-1.5 hover:bg-field"><EllipsisVertical className="size-4" /></span>}>{(close) => <><MenuItem onClick={() => { close(); setEditing(true); }}>Edit Policy</MenuItem>{!editing && <MenuItem onClick={() => { close(); const status = p.status === "Active" ? "Inactive" : "Active"; put({ status }, `${p.name} is now ${status.toLowerCase()} for all flight types.`); }}>{p.status === "Active" ? "Deactivate Policy" : "Activate Policy"}</MenuItem>}</>}</Menu>
      </div>
      <div className="px-4 py-6 sm:px-6">
        {editing ? <Details {...props} saved={policy} clients={names} /> : <dl className="grid gap-6 sm:grid-cols-2"><Info label="Policy ID">{policyRef(p.id)}</Info><Info label="Policy Name">{p.name}</Info><Info label="Status">{p.status}</Info><Info label="Client">{p.client}</Info><Info label="Priority">{PRIORITY[clientScope(p.client)]}</Info><Info label="Cabin Type">{p.cabin}</Info><Info label="Description">{p.description || "-"}</Info></dl>}
        {p.status === "Draft" && <div className="mt-6"><Rule>Passengers don't get this policy yet. Set a refund or compensation, save, then choose Activate Policy from the menu.</Rule></div>}
        <div className="mt-8 mb-5"><Tabs small items={VIEWS} value={view} onChange={setView} /></div>
        {view === "Policy Matrix" && <Matrix {...props} editing={editing} setEditing={setEditing} />}
        {view === "Refund" && <Refund {...props} />}
        {view === "Reprotection" && <Reprotection {...props} />}
        {view === "Compensation" && <Compensation {...props} />}
        {view === "Accommodation" && <Accommodation {...props} />}
        <FormError>{error}</FormError>
        <div className="mt-5 flex justify-end gap-3"><Button disabled={!dirty && !editing} onClick={() => { set(policy); setEditing(false); }}>Cancel</Button><Button look="primary" busy={busy} disabled={!dirty} onClick={() => put(p, "Your policy changes were saved.")}>Save Changes</Button></div>
      </div>
    </Card>
  );
}

/* The list holds each policy's name and status. Its rules load when it is opened. */
function Full({ id, onSaved }: { id: string; onSaved: (m: string) => void }) {
  const { data, setData, error, reload } = useData<Policy>(`/policies/${id}`);
  const [saved, setSaved] = useState(0);
  return data ? <Editor key={saved} policy={data} onSaved={(next, m) => { setData(next); setSaved(saved + 1); onSaved(m); }} /> : <Card><Loading error={error} retry={reload} /></Card>;
}

export default function Policies() {
  const toast = useToast();
  const { data, error, reload } = useData<Policy[]>("/policies");
  const navigate = useNavigate();
  const { id } = useParams();
  const [search, setSearch] = useState("");
  if (!data) return <Loading error={error} retry={reload} />;
  /* The address holds a policy (/policies/POL-1) or a flight type (/policies/international-flight). */
  const asked = data.find((p) => p.id === id) ?? data.find((p) => policyRef(p.id) === id);
  const route = asked?.route ?? ROUTES.find((r) => slug(`${r} Flight`) === id) ?? ROUTES[0];
  const onRoute = data.filter((p) => p.route === route);
  const policy = asked ?? onRoute[0];
  const q = search.trim().toLowerCase();
  /* A search looks through every flight type, so a policy ID from a request is always found. */
  const list = (q ? data : onRoute).filter((p) => `${p.id} ${p.name}`.toLowerCase().includes(q));
  const open = (path: string) => navigate(path, { state: { keepScroll: true } });
  return (
    <>
      <PageHeader title="Policy Management" sub="Manage system rules and configurations"><ButtonLink to="/policies/new" look="primary"><Plus className="size-4" aria-hidden />New Policy</ButtonLink></PageHeader>
      <div className="grid items-start gap-6 xl:grid-cols-[300px_1fr] 2xl:grid-cols-[440px_1fr]">
        <Card className="overflow-hidden"><div className="p-4"><SearchBox placeholder="Search by policy ID or name" value={search} onChange={setSearch} className="sm:w-full!" /></div>
          <ul>{list.map((p) => <li key={p.id} className="border-t border-line"><button type="button" aria-pressed={p.id === policy?.id} onClick={() => open(`/policies/${p.id}`)} className={`block w-full border-l-4 px-4 py-4 text-left ${p.id === policy?.id ? "border-brand bg-brand-soft" : "border-transparent hover:bg-field"}`}><span className="flex items-center justify-between gap-3"><span className="min-w-0 text-base font-medium break-words">{p.name}</span><Chip>{p.status}</Chip></span><span className="mt-1.5 block text-[13px] text-ink-2">{p.summary}</span><span className="mt-1.5 block text-xs text-muted">{clientScope(p.client) === "one" ? `Specific client: ${p.client}` : p.client}</span><span className="mt-1.5 block text-xs break-all text-muted">Policy ID: {policyRef(p.id)}{q && `, ${p.route}`}</span><span className="mt-2 block text-xs text-muted">Last updated: {p.updated}</span></button></li>)}{!list.length && <li className="px-6 py-10 text-center text-muted">{q ? "No policies match your search." : `No ${route.toLowerCase()} policies yet.`}</li>}</ul>
        </Card>
        <div className="min-w-0 space-y-6">
          <div role="group" aria-label="Flight type" className="flex w-fit max-w-full flex-wrap rounded-full bg-[#edf2fa]">{ROUTES.map((r) => <button key={r} type="button" aria-pressed={r === route} onClick={() => open(r === ROUTES[0] ? "/policies" : `/policies/${slug(`${r} Flight`)}`)} className={`h-11 rounded-full px-6 font-medium ${r === route ? "bg-brand text-white" : "hover:text-brand"}`}>{r} Flight</button>)}</div>
          {policy ? <Full key={policy.id} id={policy.id} onSaved={(m) => { void reload(); toast(m); }} />
            : <Card className="px-6 py-20 text-center"><p className="text-lg font-semibold">No {route.toLowerCase()} policies yet</p><p className="mt-1 text-muted">Create one with New Policy and choose {route} as the route.</p></Card>}
        </div>
      </div>
    </>
  );
}

export function NewPolicy() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: clients } = useData<Client[]>("/clients");
  const { active: cabins } = useList("Cabin Types");
  const { busy, error, save } = useSave();
  const [f, setF] = useState({ route: "", cabin: "", client: "", description: "" });
  const names = [...new Set((clients ?? []).map((c) => c.name))].sort((a, b) => Number(isGeneral(b)) - Number(isGeneral(a)));
  const pickClient = clients?.find((c) => c.name === f.client);
  const name = f.route && f.cabin && f.client ? policyName(f.route, f.cabin, f.client) : "";
  const [file, setFile] = useState("");
  const [bad, setBad] = useState("");
  const pick = (x?: File) => { if (!x) return; if (!/\.(svg|png|jpe?g|pdf|csv)$/i.test(x.name)) return setBad("Please choose an SVG, PNG, JPG, PDF or CSV file."); setBad(""); setFile(x.name); };
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => { const policies = await api.get<Policy[]>("/policies").catch(() => []); if (policies.some((p) => p.cabin === f.cabin && p.client === f.client)) throw new Error("A policy for this cabin and client already exists. Open it and choose the flight type at the top."); const made = await api.post<Policy>("/policies", { ...f, clientId: pickClient?.id }); toast(`${made.name} was created.`); navigate(`/policies/${made.id}`); }); };
  const template = () => api.get<ListItem[]>(`/lists/${encodeURIComponent("Ticket Classes")}`).then((list) => {
    const classes = list.filter((x) => x.active).map((x) => x.label);
    downloadCsv("policy-template", ["Category", "Sub-Category", ...classes], [["Trip", "One-Way", ...classes.map((_, i) => (i < 2 ? "Yes" : "No"))]]);
  }, (e: Error) => toast(e.message, true));
  return (
    <>
      <PageHeader title="Policy Management" sub="Manage system rules and configurations"><ButtonLink to="/policies" className="border-transparent! text-brand!">← Back</ButtonLink></PageHeader>
      <h2 className="mb-4 text-xl font-semibold">Create New Policy</h2>
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,966px)_minmax(260px,1fr)] 2xl:gap-[72px]">
        <Card className="p-6"><form onSubmit={submit} className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2"><Select label="Route" placeholder="Select" required options={ROUTES} value={f.route} onChange={(e) => setF({ ...f, route: e.target.value })} /><Select label="Cabin Type" placeholder="Select" required options={cabins} value={f.cabin} onChange={(e) => setF({ ...f, cabin: e.target.value })} /></div>
          <Select label="Client" placeholder="Select" required options={names} value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })} hint={f.client ? CLIENT_HINT[isGeneral(f.client) ? "kind" : "one"] : "These come from Client Management."} />
          <div className="rounded-lg bg-brand-soft px-5 py-4" aria-live="polite"><p className="text-[13px] text-ink-2">Policy name (created for you)</p><p className="mt-1 font-semibold break-words">{name || <span className="font-normal text-muted">Choose a route, cabin type and client</span>}</p></div>
          <TextArea label="Description" placeholder="Enter policy description" rows={6} required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <FormError>{error}</FormError>
          <div className="flex gap-3"><ButtonLink to="/policies">Cancel</ButtonLink><Button type="submit" look="primary" busy={busy}>Create Policy</Button></div>
        </form></Card>
        <aside className="rounded-xl bg-brand-soft p-5"><h3 className="text-base font-semibold">Policy Template</h3><p className="mt-1.5 mb-4 text-[13px]">Download and upload policy template</p>
          <Button className="w-full" onClick={template}>Download Template<Download className="size-4" aria-hidden /></Button>
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }} className="mt-4 block rounded-lg border border-dashed border-brand/60 px-4 py-7 text-center text-[13px] has-focus-visible:outline-2 has-focus-visible:outline-brand"><input type="file" className="sr-only" accept=".svg,.png,.jpg,.jpeg,.pdf,.csv" onChange={(e) => pick(e.target.files?.[0])} /><strong className="font-semibold text-brand">{file ? "Choose another file" : "Click to upload"}</strong>{!file && " or drag and drop"}<span className="mt-1.5 block">{file || "SVG, PNG, JPG, PDF or CSV"}</span></label>
          {bad && <p role="alert" className="mt-3 text-[13px] text-[#b3261e]">{bad}</p>}
          {file && <p className="mt-3 text-[13px] text-ink-2">File storage isn't connected yet, so this file won't be saved with the policy.</p>}
        </aside>
      </div>
    </>
  );
}
