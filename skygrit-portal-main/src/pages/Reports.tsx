import { useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BedDouble, CircleAlert, CircleCheck, Clock, Download, FileText, MessageSquare, Plane, Send, ShieldCheck, TrendingUp, TriangleAlert, UserRound } from "lucide-react";
import { StatCard } from "../components/Dashboard";
import { useToast } from "../components/toast";
import { Button, Card, Chip, DateRange, Loading, PageHeader, Table, Tabs } from "../components/ui";
import { REPORT_TABS } from "../data/reports";
import type { Report } from "../data/reports";
import { downloadCsv } from "../lib/format";
import type { Range } from "../lib/format";
import { useData } from "../lib/useData";

const ICONS: Record<string, ReactNode> = { alert: <CircleAlert />, clock: <Clock />, trend: <TrendingUp />, check: <CircleCheck />, message: <MessageSquare />, naira: <span className="text-lg font-bold">₦</span>, warn: <TriangleAlert />, plane: <Plane />, user: <UserRound />, send: <Send />, shield: <ShieldCheck />, file: <FileText />, bed: <BedDouble /> };
const slug = (t: string) => t.toLowerCase().replace(/\W+/g, "-");
const CHIPS = ["Pending", "Completed", "Cancelled", "Reconciled", "Submitted"];
const show = (v: string): ReactNode => CHIPS.includes(v) ? <Chip>{v}</Chip> : /^✓|Sent$/.test(v) ? <span className="text-[#15803d]">{v}</span> : /^✗/.test(v) ? <span className="text-[#d32f2f]">{v}</span> : /^⚠|Retry$/.test(v) ? <span className="text-[#a16207]">{v}</span> : v;
const Title = ({ children, action }: { children: ReactNode; action?: ReactNode }) => <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">{children}</h2>{action}</div>;
const link = "font-medium text-brand hover:underline";

function DataTable({ title, head, rows, filter, more }: { title: string; head: string[]; rows: string[][]; filter?: { column: number; options: string[] }; more?: string }) {
  const [pick, setPick] = useState("All");
  const list = filter && pick !== "All" ? rows.filter((r) => r[filter.column] === pick) : rows;
  return (
    <Card className="p-6"><Title action={filter ? <span className="flex gap-1">{filter.options.map((o) => <button key={o} type="button" aria-pressed={o === pick} onClick={() => setPick(o)} className={`rounded-md border px-3 py-1.5 text-[13px] font-medium ${o === pick ? "border-[#d6e4fb] bg-[#d6e4fb] text-brand" : "border-line hover:bg-field"}`}>{o}</button>)}</span> : more && <button type="button" onClick={() => downloadCsv(slug(title), head, rows)} className={link}>Download CSV</button>}>{title}</Title>
      <div className="rounded-lg border border-line"><Table rows={list} rowKey={(r) => r.join("|")} empty="Nothing in this period." columns={head.map((h, i) => ({ head: h, cell: (r: string[]) => show(r[i]) }))} /></div></Card>
  );
}

function TabReport({ tab, range, setRange }: { tab: string; range: Range; setRange: (r: Range) => void }) {
  const toast = useToast();
  const { data, error, reload } = useData<Report>(`/reports/${tab}?from=${range.from}&to=${range.to}`);
  /* Figures for the dates chosen before are never shown under new dates. */
  const report = data?.range?.from === range.from && data.range.to === range.to ? data : undefined;
  const { stats, columns, blocks } = report ?? { stats: [], blocks: [] };
  const exportStats = (name: string) => downloadCsv(slug(name), ["Metric", "Value"], stats.map(([l, v]) => [l, v]));

  return (
    <>
      <div className="no-print mt-7 mb-6 flex flex-wrap items-center gap-3"><DateRange value={range} onChange={setRange} /><span className="mr-auto text-[13px] text-muted">{(range.from || range.to) && report?.dates}</span><Button disabled={!report} onClick={() => window.print()}><Download className="size-4" aria-hidden />Export PDF</Button><Button look="primary" disabled={!report} onClick={() => { exportStats(`skygrit-${tab}`); toast(`${tab} figures downloaded.`); }}><Download className="size-4" aria-hidden />Export CSV</Button></div>
      {!report && <Loading error={error} retry={reload} />}
      <div className={`grid gap-6 sm:grid-cols-2 ${columns === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4"}`}>{stats.map(([label, value, icon, tone]) => <StatCard key={label} label={label} value={value} tone={tone} icon={ICONS[icon]} />)}</div>
      <div className="mt-6 space-y-6">
        {blocks.map((b, i) => {
          if (b.kind === "units") return <Card key={i} className="p-6"><Title>{b.title}</Title><div className={`grid gap-5 md:grid-cols-2 ${b.units.length === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>{b.units.map((u) => <div key={u.name} className="rounded-lg border border-line bg-[#fafbfc] p-5"><p className="flex items-center justify-between gap-3 font-semibold">{u.name}{u.badge && <span className="rounded-full border border-line bg-white px-2.5 py-0.5 text-xs font-normal">{u.badge}</span>}</p><dl className={b.units.length === 4 ? "mt-3 space-y-2" : "mt-4 grid grid-cols-2 gap-4"}>{u.items.map(([l, v, c]) => <div key={l} className={b.units.length === 4 ? "flex justify-between text-[13px]" : ""}><dt className="text-[13px] text-ink-2">{l}</dt><dd className={b.units.length === 4 ? "font-semibold" : "mt-1 text-base font-semibold"} style={{ color: c }}>{v}</dd></div>)}</dl></div>)}</div></Card>;
          if (b.kind === "table") return <DataTable key={tab + i} {...b} />;
          return null;
        })}
      </div>
    </>
  );
}

export default function Reports() {
  const { tab: param = "overview" } = useParams();
  const navigate = useNavigate();
  const [range, setRange] = useState<Range>({ from: "", to: "" });
  const tab = REPORT_TABS.find((k) => k.toLowerCase() === param) ?? "Overview";
  return (
    <>
      <PageHeader title="Reports & Analytics" sub="Figures from your live requests, passengers and messages" />
      <Tabs items={REPORT_TABS} value={tab} onChange={(t) => navigate(`/reports/${t.toLowerCase()}`)} />
      <TabReport key={tab} tab={tab} range={range} setRange={setRange} />
    </>
  );
}
