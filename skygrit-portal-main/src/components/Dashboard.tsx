import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { CircleAlert, CircleCheck, CircleX, Clock, FileText, Plane, TrendingUp } from "lucide-react";
import { requestColumns } from "../lib/requestColumns";
import { useData } from "../lib/useData";
import type { Loaded } from "../lib/useData";
import { ago, inRange, naira } from "../lib/format";
import type { Dashboard as Data, RequestRow } from "../types";
import { Card, DateRange, Loading, PageHeader, StatusDot, Table, Toggle } from "./ui";

const TONES = { blue: "bg-[#dbe7ff] text-[#1d4fc4]", yellow: "bg-[#fff3b0] text-[#a16207]", red: "bg-[#ffdcdc] text-[#c62828]", green: "bg-[#d5fbe0] text-[#15803d]" };
export type Tone = keyof typeof TONES;

export function StatCard({ label, value, icon, tone, change, since = "from last month", good = true }: { label: string; value: string; icon: ReactNode; tone: Tone; change?: string; since?: string; good?: boolean }) {
  return (
    <Card className="p-5">
      <div className="flex justify-between gap-3">
        <div><p className="text-[13px] font-medium text-[#4b5563]">{label}</p><p className="mt-1 text-2xl font-semibold text-[#111827]">{value}</p></div>
        <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-lg [&>svg]:size-5 ${TONES[tone]}`}>{icon}</span>
      </div>
      {change && <p className="mt-3 text-xs text-muted"><span className={`mr-2 font-medium ${good ? "text-[#15803d]" : "text-[#c62828]"}`}>{change}</span>{since}</p>}
    </Card>
  );
}

const series = () => [["Queue", "#f5a623"], ["In Progress", "#2f80ed"], ["Review", "#7c5cdb"], ["Approved", "#2a9d62"], ["Declined", "#e5485d"], ["Cancelled", "#8a9196"]] as const;
/* The same table worked out from real requests: one row for each group, one column for each status. */
const DAYS: Record<string, number> = { Weekly: 7, Monthly: 30, Yearly: 365 };
function counted(all: RequestRow[], period: string, percent: boolean) {
  const since = Date.now() - DAYS[period] * 86_400_000;
  return GROUPS.map((g) => {
    const mine = all.filter((r) => (r.type === g || (g === "Cancellation" && r.type === "Refund")) && Date.parse(r.date.replace(" ", "T")) >= since);
    return series().map(([s]) => { const n = mine.filter((r) => r.status === s).length; return percent ? Math.round((n / (mine.length || 1)) * 100) : n; });
  });
}
const GROUPS = ["Cancellation", "Accommodation", "Rebooking", "Reprotection", "Compensation"];
function TrendChart({ rows, percent }: { rows: number[][]; percent: boolean }) {
  const SERIES = series();
  const peak = Math.max(1, ...rows.flat());
  const step = percent ? (peak > 60 ? 20 : 10) : [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => peak / s <= 6) ?? 5000;
  const top = percent ? Math.min(100, Math.ceil((peak * 1.04) / step) * step) : Math.ceil((peak * 1.04) / step) * step;
  const W = 960, H = 470, L = 52, B = 34, T = 26;
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const group = (W - L) / GROUPS.length;
  const show = (v: number) => (percent ? `${v}%` : v.toLocaleString("en-NG"));
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[620px]" role="img" aria-label={`${percent ? "Share" : "Number"} of requests by status. ${GROUPS.map((g, i) => `${g}: ${SERIES.map(([s], j) => `${s} ${show(rows[i][j])}`).join(", ")}`).join(". ")}.`}>
        {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((v) => <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke="#e8eaed" /><text x={L - 10} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#5d666b">{show(v)}</text></g>)}
        {GROUPS.map((g, i) => (
          <g key={g}>
            {rows[i].map((v, j) => {
              const x = L + group * i + (group - SERIES.length * 28 + 4) / 2 + j * 28;
              return <g key={j}><title>{`${g}, ${SERIES[j][0]}: ${show(v)}`}</title><path d={`M${x} ${y(0)}V${y(v) + 4}q0-4 4-4h16q4 0 4 4V${y(0)}z`} fill={SERIES[j][1]} /><text x={x + 12} y={y(v) - 7} textAnchor="middle" fontSize={percent || top < 1000 ? 11 : 9} fontWeight="500" fill="#263238">{percent || v < 10000 ? show(v) : `${Math.round(v / 1000)}k`}</text></g>;
            })}
            <text x={L + group * (i + 0.5)} y={H - 8} textAnchor="middle" fontSize="13" fill="#263238">{g}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function Dashboard() {
  const [range, setRange] = useState({ from: "", to: "" });
  const [numbers, setNumbers] = useState(false);
  const [period, setPeriod] = useState("Weekly");
  const { data, error, reload } = useOutletContext<Loaded<Data>>();
  const { data: all } = useData<RequestRow[]>("/requests/rows");
  if (!data) return <Loading error={error} retry={reload} />;

  const pending = range.from || range.to ? (all ?? []).filter((r) => r.status === "Queue" && inRange(r.date, range)).slice(0, 5) : data.pending;
  const change = (k: "refunds" | "cancellations" | "settled") => { const c = data.changes?.[k]; return c == null ? {} : { change: `${c > 0 ? "+" : ""}${c}%`, since: "from the 30 days before", good: c >= 0 }; };
  const activity = data.activity.filter((a) => inRange(a.at, range)).slice(0, 5);

  return (
    <>
      <PageHeader title="Dashboard" sub="Operations Summary"><DateRange value={range} onChange={setRange} /></PageHeader>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-7">
        <StatCard label="Total Refunds" value={data.totals.refunds.toLocaleString("en-NG")} icon={<TrendingUp />} tone="blue" {...change("refunds")} />
        <StatCard label="Pending Approvals" value={data.totals.pending.toLocaleString("en-NG")} icon={<Clock />} tone="yellow" good={false} />
        <StatCard label="Total Cancellations" value={data.totals.cancellations.toLocaleString("en-NG")} icon={<CircleAlert />} tone="red" {...change("cancellations")} good={(data.changes?.cancellations ?? 1) <= 0} />
        <StatCard label="Settled Amount" value={naira(data.totals.settled)} icon={<CircleCheck />} tone="green" {...change("settled")} />
      </div>

      <Card className="mt-6">
        <div className="flex items-center justify-between px-6 pt-5 pb-1"><h2 className="text-lg font-semibold">Pending Approvals</h2><Link to="/requests?status=Queue" className="font-medium text-brand hover:underline">View all</Link></div>
        <Table dense rows={pending} rowKey={(r) => r.id} empty="No approvals waiting in this period." columns={[...requestColumns,
          { head: "Status", cell: (r) => <StatusDot status={r.status} /> },
          { head: <span className="sr-only">Action</span>, className: "text-right", cell: (r) => <Link to={`/requests/${r.id}`} className="font-medium text-brand hover:underline">Review</Link> }]} />
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card className="min-w-0 bg-[#fafbfd] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 px-2">
            <h2 className="text-lg font-semibold">Request Trends</h2>
            <span className="flex items-center gap-3 font-medium"><span className={numbers ? "text-muted" : ""}>Percentage</span><Toggle label="Show numbers instead of percentages" on={numbers} onChange={setNumbers} /><span className={numbers ? "" : "text-muted"}>Number</span></span>
            <span className="flex gap-1">{Object.keys(DAYS).map((p) => <button key={p} type="button" aria-pressed={p === period} onClick={() => setPeriod(p)} className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${p === period ? "bg-[#d6e4fb] text-brand" : "text-ink-2 hover:bg-line"}`}>{p}</button>)}</span>
          </div>
          <div className="mt-4 rounded-xl border border-line bg-white p-5">
            <div className="mb-3 flex flex-wrap justify-between gap-3">
              <div><h3 className="font-semibold">Disruption requests by status</h3><p className="text-[13px] text-muted">{numbers ? "Number of" : "Share of"} requests for each option</p></div>
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">{series().map(([s, c]) => <li key={s} className="flex items-center gap-1.5"><span className="size-2.5 rounded-xs" style={{ background: c }} />{s}</li>)}</ul>
            </div>
            <TrendChart rows={counted(all ?? [], period, !numbers)} percent={!numbers} />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Recent Activity</h2><Link to="/audit" className="font-medium text-brand hover:underline">View all</Link></div>
          <ul className="mt-3">
            {activity.map((a, i) => (
              <li key={i} className="flex gap-4 border-b border-line py-5 last:border-0">
                <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full [&>svg]:size-4 ${a.kind === "cancel" ? TONES.red : a.kind === "policy" ? TONES.blue : TONES.green}`}>{a.kind === "cancel" ? <CircleX /> : a.kind === "policy" ? <FileText /> : <Plane />}</span>
                <div><p className="font-semibold">{a.title}</p><p className="mt-1 text-[13px] leading-5 text-muted">{a.text}</p><p className="mt-1 text-[13px] text-ink-2">{ago(a.at)}</p></div>
              </li>
            ))}
            {!activity.length && <li className="py-10 text-center text-muted">No activity in this period.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
