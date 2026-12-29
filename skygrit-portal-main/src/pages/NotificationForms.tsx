import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Mail, MessageSquare, Pencil } from "lucide-react";
import { useToast } from "../components/toast";
import { BackLink, Button, ButtonLink, Card, CardTitle, Check, Chip, Confirm, FormError, Input, Loading, PageHeader, Select, StatusDot, Table, Tabs, TextArea } from "../components/ui";
import { api } from "../lib/api";
import { useTab } from "../lib/tabs";
import { useData } from "../lib/useData";
import { useList, withCurrent } from "../lib/useList";
import { useSave } from "../lib/useSave";
import type { Channel, Client, Passenger, Template, Trigger } from "../types";

const TITLE = "Notification Engine", SUB = "Configure and manage passenger communications across all channels";
const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const TEMPLATE_TABS = ["Preview", "Version History"];
const CHANNEL_TABS = ["Settings", "Advanced", "Webhooks"];
const SAMPLE: Record<string, string> = { passenger_name: "John Smith", pnr: "ABC123", flight_number: "WB554", departure_time: "15 Jan 2027, 10:30", reference: "REQ-000123", request_type: "Refund", status: "In Progress", amount: "250.00", reason: "Flight cancelled" };
const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (m, k: string) => SAMPLE[k] ?? m);
const Channels = ({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) => <fieldset><legend className="mb-2 font-medium">Channels</legend><div className="flex flex-wrap gap-x-8 gap-y-2">{["Email", "SMS", "WhatsApp"].map((c) => <Check key={c} label={c} checked={value.includes(c)} onChange={() => onChange(flip(value, c))} />)}</div></fieldset>;

function TemplateEditor({ template, clients }: { template?: Template; clients: string[] }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { busy, error, save } = useSave();
  const { active: categories } = useList("Notification Categories");
  const [f, setF] = useState({ name: template?.name ?? "", category: template?.category ?? "", client: template?.client ?? "", channels: template?.channels ?? ["Email", "SMS"], subject: template?.subject ?? "Your booking is confirmed - {{pnr}}", body: template?.body ?? "Dear {{passenger_name}},\n\nYour booking is confirmed!\n\nPNR: {{pnr}}\nFlight: {{flight_number}}\nDeparture: {{departure_time}}\n\nThank you for choosing us!" });
  const submit = (status: "Draft" | "Published") => save(async () => {
    if (!f.channels.length) throw new Error("Please choose at least one channel.");
    const body = { ...f, client: f.client || "All", status };
    const saved = template ? await api.put<Template>(`/templates/${template.id}`, body) : await api.post<Template>("/templates", body);
    toast(status === "Draft" ? "Saved as a draft." : `${saved.name} is published.`);
    navigate(`/notifications/templates/${saved.id}`);
  });
  return (
    <>
      <PageHeader title={TITLE} sub={SUB}><BackLink to="/notifications/templates" /></PageHeader><h2 className="mb-5 text-xl font-semibold">{template ? "Edit Template" : "Create New Template"}</h2>
      <Card className="p-6"><form className="space-y-5" onSubmit={(e: FormEvent) => { e.preventDefault(); submit("Published"); }}>
        <div className="grid gap-5 sm:grid-cols-2"><Input label="Template Name" required placeholder="Enter template name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><Select label="Category" required placeholder="Select" options={withCurrent(categories, f.category)} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></div>
        <Select label="Client" placeholder="Select" options={["All", ...new Set(clients)]} value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })} />
        <Channels value={f.channels} onChange={(channels) => setF({ ...f, channels })} />
        <Input label="Subject Line (Email)" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /><TextArea label="Message Content" required rows={11} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        <FormError>{error}</FormError><div className="flex flex-wrap justify-end gap-3"><ButtonLink to="/notifications/templates">Cancel</ButtonLink><Button busy={busy} onClick={() => submit("Draft")}>Save as Draft</Button><Button type="submit" look="primary" busy={busy}>Publish Template</Button></div>
      </form></Card>
    </>
  );
}
export function TemplateForm() {
  const { id } = useParams();
  const { data: t, error, reload } = useData<Template>(`/templates/${id}/edit`, !!id);
  const { data: clients, error: noClients, reload: again } = useData<Client[]>("/clients");
  if (!clients || (id && t?.id !== id)) return <Loading error={error || noClients} retry={() => { if (id) void reload(); void again(); }} />;
  return <TemplateEditor key={id ?? "new"} template={id && t ? { ...t, client: clients.find((c) => c.id === t.client)?.name ?? t.client } : undefined} clients={clients.map((c) => c.name)} />;
}

export function TemplateDetails() {
  const { id = "" } = useParams();
  const toast = useToast();
  const { data: t, setData, error, reload } = useData<Template>(`/templates/${id}`);
  const [tab, setTab] = useTab(TEMPLATE_TABS, `/notifications/templates/${id}`);
  const { busy, save } = useSave();
  if (!t) return <Loading error={error} retry={reload} />;
  const restore = (v: Template["versions"][0]) => save(async () => { try { setData(await api.put<Template>(`/templates/${id}`, { restore: v.version })); toast(`Version ${v.version} was restored.`); } catch (e) { toast((e as Error).message, true); } });
  const sms = fill(t.body).replace(/\s*\n+\s*/g, " ");
  const u = t.usage, share = (n: number) => (u?.total ? Math.round((n / u.total) * 1000) / 10 : 0);
  const bar = (label: string, value: string, pct: number, color: string, note?: string) => <div><p className="flex justify-between"><span>{label}</span><span className="font-medium" style={{ color }}>{value}</span></p><div className="mt-1.5 h-1.5 rounded-full bg-[#dfe3e7]"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} /></div>{note && <p className="mt-1 text-xs text-ink-2">{note}</p>}</div>;
  return (
    <>
      <PageHeader title={t.name} sub={<span className="flex flex-wrap gap-x-8"><span>Category: {t.category}</span><span>{t.versions[0] ? `Version ${t.versions[0].version}` : "Not published yet"}</span><span>Updated: {t.updated}</span></span>}><BackLink to="/notifications/templates" /></PageHeader>
      <div className="grid items-start gap-8 xl:grid-cols-[2fr_1fr]">
        <Card><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pr-5"><div className="-mb-px"><Tabs small items={TEMPLATE_TABS} value={tab} onChange={setTab} /></div><div className="flex items-center gap-3 py-2"><Chip>{t.status}</Chip><ButtonLink to={`/notifications/templates/${id}/edit`} size="sm"><Pencil className="size-3.5" aria-hidden />Edit</ButtonLink></div></div>
          {tab === "Preview" ? <div className="space-y-6 p-6">
            {t.channels.includes("Email") && <section><h2 className="mb-3 font-medium">Email Preview</h2><div className="rounded-lg border border-line"><p className="border-b border-line bg-field px-5 py-3">Subject: {fill(t.subject)}</p><p className="px-5 py-5 leading-6 whitespace-pre-line">{fill(t.body)}</p></div></section>}
            {t.channels.includes("SMS") && <section><h2 className="mb-3 font-medium">SMS Preview</h2><div className="max-w-md rounded-lg border border-line p-4"><p className="rounded-lg bg-[#d6e4fb] p-4 leading-6">{sms}</p><p className="mt-2 text-xs text-ink-2">{sms.length} characters</p></div></section>}
          </div> : <ol className="space-y-3 p-5">{!t.versions.length && <li className="py-10 text-center text-muted">A version is saved each time you publish.</li>}{t.versions.map((v, i) => <li key={v.version} className="rounded-lg border border-line px-5 py-4"><div className="flex items-center justify-between gap-3"><p className="flex items-center gap-3 font-semibold">Version {v.version}{i === 0 && <Chip>Current</Chip>}</p>{i > 0 && <button type="button" disabled={busy} onClick={() => restore(v)} className="font-medium text-brand hover:underline">Restore</button>}</div><p className="mt-1.5 text-ink-2">{v.note}</p><p className="mt-1.5 flex flex-wrap gap-x-8 text-[13px] text-muted"><span>Updated: {v.updated}</span><span>By: {v.by}</span></p></li>)}</ol>}
        </Card>
        <div className="space-y-6"><Card><CardTitle>Template Info</CardTitle><dl className="space-y-5 p-6"><div><dt className="text-ink-2">Channels</dt><dd className="mt-1.5 flex flex-wrap gap-2">{t.channels.map((c) => <span key={c} className="flex items-center gap-1.5 rounded bg-field px-2.5 py-1 text-xs">{c === "Email" ? <Mail className="size-3.5" aria-hidden /> : <MessageSquare className="size-3.5" aria-hidden />}{c}</span>)}</dd></div><div><dt className="text-ink-2">Client</dt><dd className="mt-1 font-medium">{t.client}</dd></div><div><dt className="text-ink-2">Last Updated</dt><dd className="mt-1 font-medium">{t.updated}</dd></div></dl></Card>
          <Card><CardTitle>Usage Statistics</CardTitle>{u?.total ? <div className="space-y-5 p-6"><p className="flex justify-between"><span>Total Messages</span><span className="font-semibold">{u.total.toLocaleString("en-NG")}</span></p>{bar("Sent", String(u.sent), share(u.sent), "#15803d")}{bar("Failed", String(u.failed), share(u.failed), "#d32f2f")}{bar("Channel not set up", String(u.notConfigured), share(u.notConfigured), "#a16207")}<p className="text-xs text-muted">Opens and clicks aren't tracked yet.</p></div> : <p className="p-6 text-muted">This template hasn't been sent yet.</p>}</Card></div>
      </div>
    </>
  );
}

const HOURS = [2, 6, 12, 24, 48, 72];
const timing = (h: number) => `${h} ${h === 1 ? "hour" : "hours"} before departure`;

function TriggerEditor({ trigger, templates, events }: { trigger?: Trigger; templates: string[]; events: { event: string; label: string }[] }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { busy, error, save } = useSave();
  const hours = [...new Set([...HOURS, ...(trigger?.hours ? [trigger.hours] : [])])].sort((x, y) => x - y);
  const [f, setF] = useState({ name: trigger?.name ?? "", kind: trigger ? (trigger.code ? "Event" : "Timing") : "", when: trigger ? (trigger.code ? events.find((e) => e.event === trigger.code)?.label ?? "" : timing(trigger.hours ?? 24)) : "", template: trigger?.template ?? "", channels: trigger?.channels ?? ["Email", "SMS"] });
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => {
    if (!f.channels.length) throw new Error("Please choose at least one delivery channel.");
    const body = { name: f.name, template: f.template, channels: f.channels, code: f.kind === "Event" ? events.find((x) => x.label === f.when)!.event : null, hours: f.kind === "Event" ? null : hours.find((h) => timing(h) === f.when)! };
    await (trigger ? api.put(`/triggers/${trigger.id}`, body) : api.post("/triggers", body));
    toast("Trigger rule saved."); navigate("/notifications/triggers");
  }); };
  return (
    <>
      <PageHeader title={TITLE} sub={SUB}><BackLink to="/notifications/triggers" /></PageHeader><h2 className="mb-5 text-xl font-semibold">{trigger ? "Edit Trigger Rule" : "Create New Trigger Rule"}</h2>
      <Card className="p-6"><form onSubmit={submit} className="space-y-5"><Input label="Rule Name" required placeholder="Enter rule name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="grid gap-5 sm:grid-cols-2"><Select label="Trigger Type" required placeholder="Select" options={["Event", "Timing"]} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, when: "" })} /><Select label="Template" required placeholder="Select" options={templates} value={f.template} onChange={(e) => setF({ ...f, template: e.target.value })} /></div>
        <Select label="Event / Timing" required placeholder={f.kind ? "Select" : "Choose a trigger type first"} disabled={!f.kind} options={f.kind === "Timing" ? hours.map(timing) : events.map((e) => e.label)} value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })} />
        <fieldset><legend className="mb-2 font-medium">Delivery Channels</legend><div className="space-y-2.5">{[["Email", "Email (Primary)"], ["SMS", "SMS (Fallback if email fails)"], ["WhatsApp", "WhatsApp (Fallback if SMS fails)"]].map(([c, l]) => <div key={c}><Check label={l} checked={f.channels.includes(c)} onChange={() => setF({ ...f, channels: flip(f.channels, c) })} /></div>)}</div></fieldset>
        <FormError>{error}</FormError><div className="flex justify-end gap-3"><ButtonLink to="/notifications/triggers">Cancel</ButtonLink><Button type="submit" look="primary" busy={busy}>Save Trigger Rule</Button></div></form></Card>
    </>
  );
}
export function TriggerForm() {
  const { id } = useParams();
  const { data, error, reload } = useData<Trigger[]>("/triggers", !!id);
  const { data: templates } = useData<Template[]>("/templates");
  const { data: events } = useData<{ event: string; label: string }[]>("/triggers/events");
  if ((id && !data) || !templates || !events) return <Loading error={error} retry={reload} />;
  const t = id ? data?.find((x) => x.id === id) : undefined;
  return id && !t ? <Loading error="We couldn't find that trigger rule." /> : <TriggerEditor key={id ?? "new"} trigger={t} events={events} templates={templates.map((x) => x.name)} />;
}

function ChannelEditor({ channel }: { channel: Channel }) {
  const toast = useToast();
  const { busy, error, save } = useSave();
  const email = channel.id === "email";
  const [tab, setTab] = useTab(CHANNEL_TABS, `/notifications/channels/${channel.id}`);
  const [f, setF] = useState(channel);
  const set = (k: keyof Channel) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => { const next = await api.put<Channel>(`/channels/${f.id}`, f); setF({ ...next, key: "", secret: "" }); toast(`${f.name} settings saved.`); }); };
  const key = (label: string, k: "key" | "secret", saved?: boolean) => <Input label={label} type="password" autoComplete="off" value={f[k] ?? ""} onChange={set(k)} placeholder={saved ? "Saved. Type a new one to replace it" : "Not added yet"} hint={k === "key" ? "From your provider. It is never shown again after you save." : "Checks that status updates really come from your provider."} />;
  return (
    <>
      <PageHeader title={TITLE} sub={SUB}><BackLink to="/notifications/channels" /></PageHeader>
      <h2 className="mb-6 flex items-center gap-4 text-xl font-semibold"><span aria-hidden className="grid size-14 place-items-center rounded-lg bg-[#d6e4fb] text-brand">{email ? <Mail className="size-6" /> : <MessageSquare className="size-6" />}</span>{f.name} Configuration</h2>
      <div className="grid items-start gap-8 xl:grid-cols-[2.4fr_1fr]">
        <Card><Tabs small items={CHANNEL_TABS} value={tab} onChange={setTab} /><form onSubmit={submit} className="space-y-5 p-6">
          {tab === "Settings" && <>{email ? <Select label="Provider Name" required placeholder="Select" options={withCurrent(["SMTP", "SendGrid"], f.provider)} value={f.provider} onChange={set("provider")} /> : <Input label="Provider Name" required placeholder="Enter provider name" value={f.provider} onChange={set("provider")} />}{email && f.provider === "SMTP" && <><div className="grid gap-5 sm:grid-cols-2"><Input label="SMTP Host" required value={f.host ?? ""} onChange={set("host")} /><Input label="SMTP Port" required inputMode="numeric" pattern="[0-9]+" value={f.port ?? ""} onChange={set("port")} /></div><Input label="User Name" autoComplete="off" value={f.account ?? ""} onChange={set("account")} /></>}{key(f.provider === "SMTP" ? "Password" : "API Key", "key", f.hasKey)}{email ? <><div className="grid gap-5 sm:grid-cols-2"><Input label="From Email" type="email" required value={f.fromEmail} onChange={set("fromEmail")} /><Input label="From Name" required value={f.fromName} onChange={set("fromName")} /></div><Input label="Reply To Email" type="email" value={f.replyTo} onChange={set("replyTo")} /></> : <Input label="Sender ID" required maxLength={11} value={f.senderId} onChange={set("senderId")} />}</>}
          {tab === "Advanced" && <><div className="grid gap-5 sm:grid-cols-2"><Select label="Rate Limit" options={withCurrent(["50 per minute", "100 per minute", "500 per minute"], f.rate)} value={f.rate} onChange={set("rate")} /><Select label="Timeout" options={withCurrent(["10 seconds", "30 seconds", "60 seconds"], f.timeout)} value={f.timeout} onChange={set("timeout")} /><Select label="Retry Attempts" options={withCurrent(["0", "1", "2", "3", "5"], f.retries)} value={f.retries} onChange={set("retries")} /><Select label="Retry Delay" options={withCurrent(["1 minute", "5 minutes", "15 minutes", "30 minutes"], f.interval)} value={f.interval} onChange={set("interval")} /></div><div className="flex flex-wrap gap-8"><Check label={email ? "Track email opens" : "Track message opens"} checked={false} disabled onChange={() => {}} /><Check label="Track link clicks" checked={false} disabled onChange={() => {}} /><p className="w-full text-[13px] text-muted">Tracking isn't available yet.</p></div></>}
          {tab === "Webhooks" && <><Input label="Webhook URL" type="url" value={f.webhook} onChange={set("webhook")} hint="Endpoint to receive delivery status updates" />{key("Webhook Secret", "secret", f.hasSecret)}<fieldset><legend className="mb-2 font-medium">Events to Subscribe</legend><div className="flex flex-wrap gap-8">{["Delivered", "Opened", "Clicked"].map((x) => <Check key={x} label={x} checked={f.events.includes(x)} onChange={() => setF({ ...f, events: flip(f.events, x) })} />)}</div></fieldset></>}
          <FormError>{error}</FormError><div className="flex flex-wrap justify-end gap-3">{tab === "Advanced" ? <Button onClick={() => setF({ ...f, rate: "100 per minute", timeout: "30 seconds", retries: "3", interval: "5 minutes"})}>Reset to Defaults</Button> : <ButtonLink to="/notifications/channels">Cancel</ButtonLink>}<Button type="submit" look="primary" busy={busy}>{tab === "Settings" ? "Save Configuration" : tab === "Advanced" ? "Save Advanced Settings" : "Save Webhook Settings"}</Button></div>
        </form></Card>
        <div className="space-y-6"><Card><CardTitle>Last 24 Hours</CardTitle><dl className="space-y-4 p-6">{[["Sent", f.today?.sent ?? 0, "text-[#15803d]"], ["Pending", f.today?.waiting ?? 0, ""], ["Failed", f.today?.failed ?? 0, "text-[#d32f2f]"], ["Not sent, channel not set up", f.today?.notSetUp ?? 0, "text-[#a16207]"]].map(([l, v, c]) => <div key={l}><dt className="text-[13px] text-ink-2">{l}</dt><dd className={`mt-0.5 text-lg font-semibold ${c}`}>{v}</dd></div>)}</dl></Card></div>
      </div>
    </>
  );
}
export function ChannelForm() {
  const { id = "" } = useParams();
  const { data, error, reload } = useData<Channel>(`/channels/${id}`);
  return data ? <ChannelEditor key={id} channel={data} /> : <Loading error={error} retry={reload} />;
}

const METHODS = ["Flight Number", "PNR/Ticket Number", "Email/Phone Number"];
export function InstantNotification() {
  const navigate = useNavigate();
  const toast = useToast();
  const find = useSave();
  const send = useSave();
  const [method, setMethod] = useState("");
  const [value, setValue] = useState("");
  const [people, setPeople] = useState<Passenger[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const writing = useParams().step === "message" && picked.length > 0;
  const [m, setM] = useState({ channels: ["Email", "SMS"], subject: "Update on your flight {{flight_number}}", body: "Dear {{passenger_name}},\n\nWe have an update about your flight {{flight_number}} (PNR {{pnr}}), scheduled for {{departure_time}}.\n\nThank you." });
  const search = (e: FormEvent) => { e.preventDefault(); find.save(async () => { setPicked([]); setPeople(await api.get<Passenger[]>(`/notify/passengers?method=${encodeURIComponent(method)}&value=${encodeURIComponent(value)}`)); }); };
  const [asking, setAsking] = useState(false);
  const deliver = () => send.save(async () => { setAsking(false); const r = await api.post<{ queued: number }>("/notify/send", { ...m, recipients: people!.filter((p) => picked.includes(p.id)) }); toast(`Sending to ${r.queued} passenger${r.queued === 1 ? "" : "s"}. Check the log below for the result.`); navigate("/notifications/delivery"); });
  const draft = () => send.save(async () => { await api.post("/templates", { name: `Instant message ${new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`, category: "", client: "All", status: "Draft", ...m }); toast("Saved as a draft template."); navigate("/notifications/templates"); });

  if (writing) return (
    <>
      <PageHeader title={TITLE} sub={SUB} />
      <div className="space-y-5"><div className="max-w-md"><Input label="Number of Passengers" readOnly value={picked.length} className="bg-brand-soft" /></div><Channels value={m.channels} onChange={(channels) => setM({ ...m, channels })} /><Input label="Subject Line (Email)" value={m.subject} onChange={(e) => setM({ ...m, subject: e.target.value })} /><TextArea label="Message Content" rows={11} value={m.body} onChange={(e) => setM({ ...m, body: e.target.value })} /><FormError>{send.error}</FormError><div className="flex justify-end gap-3"><Button onClick={() => navigate("/notifications/instant")}>Back</Button><Button busy={send.busy} onClick={draft}>Save as Draft</Button><Button look="primary" busy={send.busy} disabled={!m.body.trim()} onClick={() => setAsking(true)}>Send Message</Button></div></div>
      {asking && <Confirm title="Send this message?" text={`${picked.length} passenger${picked.length === 1 ? "" : "s"} will get it now by ${m.channels.join(", ") || "no channel"}. It can't be taken back.`} action="Send Message" onClose={() => setAsking(false)} onConfirm={deliver} />}
    </>
  );
  return (
    <>
      <PageHeader title={TITLE} sub={SUB}><BackLink to="/notifications/templates" /></PageHeader>
      <form onSubmit={search} className="grid items-end gap-5 md:grid-cols-[1fr_1fr_auto]"><Select label="Query Method" placeholder="Select" options={METHODS} value={method} onChange={(e) => { setMethod(e.target.value); setPeople(null); }} /><Input label={method || "Search value"} placeholder={method === "Flight Number" ? "e.g. WB554" : method === "PNR/Ticket Number" ? "Enter PNR/Ticket Number" : "Enter a value"} value={value} onChange={(e) => setValue(e.target.value)} /><Button type="submit" look="primary" size="lg" busy={find.busy} disabled={!method || !value.trim()}>Search</Button></form>
      <FormError>{find.error}</FormError>
      {!people ? <p className="mt-8 rounded-xl border border-dashed border-[#d9dde1] py-20 text-center text-muted">Choose a query method and enter a value to find passengers</p> : <Card className="mt-8"><h2 className="px-6 pt-5 pb-1 text-lg font-semibold">Passenger List</h2>
        <Table dense rows={people} rowKey={(p) => p.id} empty="No passengers found. Check the value and try again." columns={[{ head: <input type="checkbox" aria-label="Select all passengers" className="size-[18px] accent-brand" checked={people.length > 0 && picked.length === people.length} onChange={(e) => setPicked(e.target.checked ? people.map((p) => p.id) : [])} />, cell: (p) => <input type="checkbox" aria-label={`Select ${p.first} ${p.last}, ${p.ticket}`} className="size-[18px] accent-brand" checked={picked.includes(p.id)} onChange={() => setPicked(flip(picked, p.id))} /> }, { head: "PNR", cell: (p) => p.pnr }, { head: "Ticket Number", cell: (p) => p.ticket }, { head: "Customer Name", cell: (p) => `${p.first} ${p.last}` }, { head: "Email", cell: (p) => p.email }, { head: "Phone", cell: (p) => p.phone }, { head: "Flight", cell: (p) => p.flight }, { head: "Date", cell: (p) => p.departs.slice(0, 10) }, { head: "Cabin Type", cell: (p) => p.cabin }, { head: "Ticket Class", cell: (p) => p.ticketClass }]} /></Card>}
      {!!people?.length && <div className="mt-6 flex items-center justify-end gap-3"><span className="mr-auto"><StatusDot status={`${picked.length} selected`} /></span><Button onClick={() => { setPeople(null); setPicked([]); }}>Cancel</Button><Button look="primary" disabled={!picked.length} onClick={() => navigate("/notifications/instant/message")}>Proceed</Button></div>}
    </>
  );
}
