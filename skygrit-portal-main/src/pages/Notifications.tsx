import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CircleAlert, CircleCheck, Clock, Copy, Eye, Mail, MessageSquare, Pencil, Plus, Settings, Smartphone, Trash2, TrendingUp } from "lucide-react";
import { StatCard } from "../components/Dashboard";
import { useToast } from "../components/toast";
import { ButtonLink, Card, CardTitle, Chip, Confirm, DateRange, Loading, PageHeader, PlainSelect, SearchBox, Select, StatusDot, Table, Tabs, Toggle } from "../components/ui";
import { api } from "../lib/api";
import { inRange } from "../lib/format";
import { useData } from "../lib/useData";
import { withCurrent } from "../lib/useList";
import type { Stats } from "../lib/serverMessages";
import type { Channel, Delivery, Template, Trigger } from "../types";

const VIEWS: Record<string, string> = { templates: "Templates", triggers: "Triggers & Rules", delivery: "Delivery & Analytics", channels: "Channel Settings" };
const iconButton = "rounded-md p-2 text-ink-2 hover:bg-field hover:text-brand";
const ICONS = { Email: Mail, SMS: MessageSquare, WhatsApp: Smartphone };

function Templates() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error, reload } = useData<Template[]>("/templates");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [gone, setGone] = useState<Template | null>(null);
  if (!data) return <Loading error={error} retry={reload} />;
  const all = `All Templates (${data.length})`;
  const rows = data.filter((t) => t.name.toLowerCase().includes(search.trim().toLowerCase()) && (!status || t.status === status));
  const copy = (t: Template) => api.post<Template>("/templates", { name: `${t.name} (copy)`, category: t.category, client: t.client, channels: t.channels, subject: t.subject, body: t.body, status: "Draft" }).then(() => { toast("A draft copy was added."); return reload(); }, (e: Error) => toast(e.message, true));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3"><SearchBox placeholder="Search templates" value={search} onChange={setSearch} /><PlainSelect aria-label="Show" box="w-52" className="h-10!" options={[all, "Published", "Draft", "Inactive"]} value={status || all} onChange={(e) => setStatus(e.target.value === all ? "" : e.target.value)} /><ButtonLink to="/notifications/templates/new" look="primary" className="ml-auto"><Plus className="size-4" aria-hidden />New Template</ButtonLink></div>
      <ul className="space-y-4">{rows.map((t) => (
        <li key={t.id}><Card className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div><p className="flex items-center gap-3 text-base font-medium">{t.name}<Chip>{t.status}</Chip></p><p className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-muted"><span>Updated: {t.updated}</span><span>Sent: {t.sent} times</span><span className="flex gap-2">{t.channels.map((c) => { const I = ICONS[c as keyof typeof ICONS] ?? Mail; return <span key={c} title={c} className="rounded bg-field p-1.5"><I className="size-3.5" aria-label={c} /></span>; })}</span></p></div>
          <div className="flex gap-1"><button type="button" aria-label={`Edit ${t.name}`} title="Edit" className={iconButton} onClick={() => navigate(`/notifications/templates/${t.id}/edit`)}><Pencil className="size-[18px]" /></button><button type="button" aria-label={`Preview ${t.name}`} title="Preview" className={iconButton} onClick={() => navigate(`/notifications/templates/${t.id}`)}><Eye className="size-[18px]" /></button><button type="button" aria-label={`Copy ${t.name}`} title="Copy" className={iconButton} onClick={() => copy(t)}><Copy className="size-[18px]" /></button><button type="button" aria-label={`Delete ${t.name}`} title="Delete" className={`${iconButton} hover:text-[#d32f2f]!`} onClick={() => setGone(t)}><Trash2 className="size-[18px]" /></button></div></Card></li>))}
        {!rows.length && <li className="py-16 text-center text-muted">{data.length ? "No templates match your search." : "No templates yet. Create your first one."}</li>}</ul>
      {gone && <Confirm title="Delete template?" text={`This removes "${gone.name}" and its version history. It can't be undone.`} action="Delete" onClose={() => setGone(null)} onConfirm={() => api.del(`/templates/${gone.id}`).then(() => { setGone(null); toast("The template was deleted."); return reload(); }, (e: Error) => { setGone(null); toast(e.message, true); })} />}
    </>
  );
}

function Triggers() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, setData, error, reload } = useData<Trigger[]>("/triggers");
  const [gone, setGone] = useState<Trigger | null>(null);
  if (!data) return <Loading error={error} retry={reload} />;
  const flip = (t: Trigger) => api.put<Trigger>(`/triggers/${t.id}`, { active: !t.active }).then((n) => { setData(data.map((x) => (x.id === n.id ? n : x))); toast(`${t.name} is now ${n.active ? "on" : "off"}.`); }, (e: Error) => toast(e.message, true));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-semibold">Trigger Rules</h2><p className="text-[13px] text-muted">Configure when and how notifications are sent to passengers</p></div><ButtonLink to="/notifications/triggers/new" look="primary"><Plus className="size-4" aria-hidden />New Trigger</ButtonLink></div>
      <ul className="space-y-5">{!data.length && <li className="py-16 text-center text-muted">No trigger rules yet. Create one to send messages automatically.</li>}{data.map((t) => (
        <li key={t.id}><Card className="px-5 py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="flex items-center gap-3 text-base font-medium">{t.name}<Chip>{t.active ? "Active" : "Inactive"}</Chip></p><p className="mt-1 text-[13px] text-muted">{t.event}</p></div><div className="flex items-center gap-2"><Toggle label={`${t.name} on`} on={t.active} onChange={() => flip(t)} /><button type="button" aria-label={`Edit ${t.name}`} className={iconButton} onClick={() => navigate(`/notifications/triggers/${t.id}/edit`)}><Pencil className="size-[18px]" /></button><button type="button" aria-label={`Delete ${t.name}`} className={`${iconButton} hover:text-[#d32f2f]!`} onClick={() => setGone(t)}><Trash2 className="size-[18px]" /></button></div></div>
          <dl className="mt-4 flex flex-wrap gap-x-14 gap-y-3">{[["Template", t.template], ["Channels", t.channels.join(", ")], ["Triggered By", t.triggeredBy]].map(([l, v]) => <div key={l}><dt className="text-[13px] text-muted">{l}</dt><dd className="mt-1 font-medium">{v}</dd></div>)}</dl><p className="mt-4 text-[13px] text-ink-2">Last triggered: {t.last}</p>{t.ready === false && <p className="mt-2 text-[13px] text-[#7a4a00]">Nothing is sent until its template is published.</p>}</Card></li>))}</ul>
      {gone && <Confirm title="Delete trigger rule?" text={`"${gone.name}" will stop sending messages. It can't be undone.`} action="Delete" onClose={() => setGone(null)} onConfirm={() => api.del(`/triggers/${gone.id}`).then(() => { setGone(null); toast("The trigger rule was deleted."); return reload(); }, (e: Error) => { setGone(null); toast(e.message, true); })} />}
    </>
  );
}

function DeliveryView() {
  const { data, error, reload } = useData<Delivery[]>("/deliveries");
  const { data: stats, error: noStats, reload: again } = useData<Stats>("/deliveries/stats");
  const [range, setRange] = useState({ from: "", to: "" });
  if (!data || !stats) return <Loading error={error || noStats} retry={() => { void reload(); void again(); }} />;
  const n = (status: string) => (stats.byStatus[status] ?? 0).toLocaleString("en-NG");
  const notices = stats.disruptionNotices;
  const fact = (label: string, value: string, note: string) => <div><p className="text-[13px] text-ink-2">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-muted">{note}</p></div>;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-semibold">Delivery & Analytics</h2><p className="text-[13px] text-muted">Totals for the last 30 days. The dates filter the log below.</p></div><DateRange value={range} onChange={setRange} /></div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total Messages" value={stats.total.toLocaleString("en-NG")} icon={<TrendingUp />} tone="blue" /><StatCard label="Sent" value={n("SENT")} icon={<CircleCheck />} tone="green" /><StatCard label="Pending" value={n("QUEUED")} icon={<Clock />} tone="yellow" /><StatCard label="Failed" value={n("FAILED")} icon={<CircleAlert />} tone="red" /></div>
      {!!stats.byStatus.NOT_CONFIGURED && <p className="mt-5 rounded-lg bg-[#fff8c9] px-4 py-3 text-[13px] text-[#7a4a00]">{n("NOT_CONFIGURED")} {stats.byStatus.NOT_CONFIGURED === 1 ? "message wasn't" : "messages weren't"} sent because the channel isn't set up.</p>}
      <Card className="mt-6"><CardTitle>Engagement Metrics</CardTitle><div className="grid gap-8 p-6 md:grid-cols-3">{fact("Email Open Rate", "-", "Not tracked yet")}{fact("Click-Through Rate", "-", "Not tracked yet")}{fact("Disruption Notices on Time", notices?.percentWithinTarget == null ? "-" : `${notices.percentWithinTarget}%`, notices ? `Target: ${notices.targetPercent}% within ${notices.targetMinutes} minutes` : "No notices yet")}</div></Card>
      <Card className="mt-6"><h3 className="px-6 pt-5 pb-1 text-lg font-semibold">Recent Delivery Logs</h3><Table dense rows={data.filter((d) => inRange(d.sentAt, range)).slice(0, 50)} rowKey={(d) => d.id} empty="Nothing was sent in this period." columns={[{ head: "Template", cell: (d) => d.template }, { head: "Recipient", cell: (d) => d.recipient }, { head: "Channel", cell: (d) => d.channel }, { head: "Status", cell: (d) => <StatusDot status={d.status} /> }, { head: "Time", cell: (d) => d.sentAt }, { head: "Reason", cell: (d) => <span className="block max-w-64 truncate" title={d.reason}>{d.reason || "-"}</span> }]} /></Card>
    </>
  );
}

function ChannelCard({ channel }: { channel: Channel }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [c, setC] = useState(channel);
  const Icon = channel.id === "email" ? Mail : MessageSquare;
  const put = (k: "retries" | "interval") => (e: { target: { value: string } }) => { const old = c; const v = e.target.value; setC({ ...c, [k]: v }); api.put(`/channels/${c.id}`, { [k]: v }).then(() => toast(`${c.name} settings saved.`), (err: Error) => { setC(old); toast(err.message, true); }); };
  const rows = [["API Key:", c.hasKey ? "Saved" : "Not added"], ...(c.id === "email" ? [["From Email:", c.fromEmail || "-"], ["From Name:", c.fromName || "-"]] : [["Sender ID:", c.senderId || "-"]])];
  const t = c.today ?? { sent: 0, failed: 0, notSetUp: 0, waiting: 0 }, tried = t.sent + t.failed + t.notSetUp;
  return (
    <Card className="p-6"><div className="flex items-center gap-4"><span aria-hidden className="grid size-14 place-items-center rounded-lg bg-[#d6e4fb] text-brand"><Icon className="size-6" /></span><div className="flex-1"><h3 className="text-lg font-semibold">{c.name}</h3><p className="text-[13px] text-muted">{c.provider ? `Provider: ${c.provider}` : "No provider yet"}</p></div><Chip>{!c.exists ? "Not set up" : c.active ? "Active" : "Inactive"}</Chip><button type="button" aria-label={`Configure ${c.name}`} className={iconButton} onClick={() => navigate(`/notifications/channels/${c.id}`)}><Settings className="size-5" /></button></div>
      <div className="mt-6 grid gap-8 lg:grid-cols-2"><div><h4 className="font-medium">Configuration</h4><dl className="mt-4 space-y-3">{rows.map(([l, v]) => <div key={l} className="flex justify-between gap-4"><dt className="text-ink-2">{l}</dt><dd className="font-medium break-all">{v}</dd></div>)}</dl></div>
        <div><h4 className="font-medium">Performance (Last 24h)</h4><dl className="mt-4 grid grid-cols-2 gap-4">{[["Sent", String(t.sent), "text-[#15803d]"], ["Pending", String(t.waiting), ""], ["Not Sent", String(t.failed + t.notSetUp), "text-[#d32f2f]"], ["Success Rate", tried ? `${Math.round((t.sent / tried) * 1000) / 10}%` : "-", "text-[#2563eb]"]].map(([l, v, tone]) => <div key={l} className="rounded-lg bg-field p-4"><dt className="text-xs text-ink-2">{l}</dt><dd className={`mt-1 text-xl font-semibold ${tone}`}>{v}</dd></div>)}</dl></div></div>
      <h4 className="mt-7 mb-3 font-medium">Retry & Failover Settings</h4><div className="grid gap-5 md:grid-cols-3"><Select label="Max Retries" disabled={!c.exists} options={withCurrent(["0", "1", "2", "3", "5"], c.retries)} value={c.retries} onChange={put("retries")} /><Select label="Retry Interval" disabled={!c.exists} options={withCurrent(["1 minute", "5 minutes", "15 minutes", "30 minutes"], c.interval)} value={c.interval} onChange={put("interval")} /><Select label="Failover Channel" disabled options={["Set in each trigger rule"]} value="Set in each trigger rule" /></div>
    </Card>
  );
}

function Channels() {
  const { data, error, reload } = useData<Channel[]>("/channels");
  if (!data) return <Loading error={error} retry={reload} />;
  return (
    <>
      <h2 className="text-xl font-semibold">Channel Settings</h2><p className="mb-6 text-[13px] text-muted">Configure delivery channels and provider settings</p>
      <div className="space-y-6">{data.map((c) => <ChannelCard key={c.id} channel={c} />)}
        <Card className="flex flex-wrap items-center justify-between gap-5 p-6"><div><h3 className="text-lg font-semibold">Test Notification</h3><p className="mt-1 text-ink-2">Send yourself a test: add yourself as a passenger, then use Instant Notification.</p></div><ButtonLink to="/notifications/instant" look="blue">Instant Notification</ButtonLink></Card></div>
    </>
  );
}

export default function Notifications() {
  const { view = "templates" } = useParams();
  const navigate = useNavigate();
  const key = view in VIEWS ? view : "templates";
  return (
    <>
      <PageHeader title="Notification Engine" sub="Configure and manage passenger communications across all channels"><ButtonLink to="/notifications/instant" look="blue">Instant Notification</ButtonLink></PageHeader>
      <Tabs items={Object.values(VIEWS)} value={VIEWS[key]} onChange={(t) => navigate(`/notifications/${Object.keys(VIEWS).find((k) => VIEWS[k] === t)}`)} />
      <div className="mt-7">{key === "templates" ? <Templates /> : key === "triggers" ? <Triggers /> : key === "delivery" ? <DeliveryView /> : <Channels />}</div>
    </>
  );
}
