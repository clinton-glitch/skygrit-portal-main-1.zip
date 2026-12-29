import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronDown, Filter, RefreshCw } from "lucide-react";
import { requestColumns } from "../lib/requestColumns";
import { TYPE_COLUMNS } from "../lib/requestTypeColumns";
import { useToast } from "../components/toast";
import { Button, Card, Check, Chip, Confirm, DateRange, Loading, Menu, MenuItem, PageHeader, Pager, SearchBox, StatusDot, Table, Tabs, boxTrigger } from "../components/ui";
import { REQUEST_TABS, useTab } from "../lib/tabs";
import { useData } from "../lib/useData";
import { useDeletedRequests } from "../lib/deletedRequests";
import { downloadCsv, inRange, naira } from "../lib/format";
import type { RequestDetail } from "../types";

const STATUSES = ["Pending", "Queue", "In Progress", "Review", "Approved", "Declined", "Cancelled"];

export default function Requests() {
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [units, setUnits] = useState<string[]>([]);
  const [range, setRange] = useState({ from: "", to: "" });
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const { data, error, loading, reload } = useData<RequestDetail[]>("/requests");
  const deleted = useDeletedRequests();
  const [asked, setAsked] = useState<RequestDetail | null>(null);

  const [tab, setTab] = useTab(REQUEST_TABS, "/requests");
  const statuses = params.getAll("status");
  const setStatuses = (status: string[]) => { const p = new URLSearchParams(); status.forEach((s) => p.append("status", s)); setParams(p, { replace: true }); setPage(0); };
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  if (!data) return <Loading error={error} retry={reload} />;
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  const gone = data.filter((r) => deleted.ids.includes(r.id)).length;
  const rows = data.filter((r) => !deleted.ids.includes(r.id) && (tab === "All" || r.type === tab || (tab === "Cancellation" && r.type === "Refund")) && (!statuses.length || statuses.includes(r.status)) && (!units.length || units.includes(r.unit)) && inRange(r.date, range)
    && (!q || `${r.id} ${r.customer} ${r.email} ${r.clientId ?? ""} ${r.policyId ?? ""}`.toLowerCase().includes(q) || (digits.length > 2 && r.phone.replace(/\D/g, "").includes(digits.replace(/^0/, "")))));
  const at = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1));
  const filters = [...statuses, ...units];

  const own = TYPE_COLUMNS[tab];

  const csv = () => own ? downloadCsv(`skygrit-${tab.toLowerCase()}-requests`, ["Request ID", "Date", "Customer Name", "Email", "Phone", ...own.map(([head]) => head), "Client ID", "Policy ID", "Business Unit", "Status"], rows.map((r) => [r.id, r.date, r.customer, r.email, r.phone, ...own.map(([, value]) => value(r)), r.clientId ?? "", r.policyId ?? "", r.unit, r.status])) : downloadCsv("skygrit-requests", ["Request ID", "Date", "Customer Name", "Type", "Email", "Phone", "Amount (NGN)", "Refund ID", "Refund Value (NGN)", "Client ID", "Policy ID", "Business Unit", "Status"], rows.map((r) => [r.id, r.date, r.customer, r.type, r.email, r.phone, r.amount, r.refundId ?? "", r.refundValue ?? "", r.clientId ?? "", r.policyId ?? "", r.unit, r.status]));

  return (
    <>
      <PageHeader title="Requests" sub="Track all requests here"><DateRange value={range} onChange={(r) => { setRange(r); setPage(0); }} /></PageHeader>
      <Tabs items={REQUEST_TABS} value={tab} onChange={(t) => { setTab(t); setPage(0); }} />
      <Card className="mt-8">
        <div className="no-print flex flex-wrap items-center gap-3 px-6 pt-5 pb-3">
          <Menu label="Filter" align="left" trigger={<span className={boxTrigger}><Filter className="size-4" aria-hidden />Filter<ChevronDown className="size-4" aria-hidden /></span>}>
            {() => <div className="space-y-2.5 px-4 py-2"><p className="font-semibold">Status</p>{STATUSES.map((s) => <div key={s}><Check label={s} checked={statuses.includes(s)} onChange={() => setStatuses(flip(statuses, s))} /></div>)}<p className="pt-1 font-semibold">Business unit</p>{[...new Set(data.map((r) => r.unit))].map((u) => <div key={u}><Check label={u} checked={units.includes(u)} onChange={() => { setUnits(flip(units, u)); setPage(0); }} /></div>)}</div>}
          </Menu>
          <SearchBox placeholder="Search by phone number" value={query} onChange={(v) => { setQuery(v); setPage(0); }} className="mr-auto sm:w-80" />
          {gone > 0 && <Button onClick={() => { deleted.restore(); toast("The deleted requests are back in the list."); }}>Restore deleted ({gone})</Button>}
          <Button busy={loading} onClick={() => reload().then(() => toast("The list is up to date."))}>{!loading && <RefreshCw className="size-4" aria-hidden />}Refresh</Button>
          <Menu label="Download" trigger={<span className={boxTrigger}>Download<ChevronDown className="size-4" aria-hidden /></span>}>{(close) => <><MenuItem onClick={() => { close(); csv(); }}>CSV (Excel)</MenuItem><MenuItem onClick={() => { close(); setTimeout(() => window.print()); }}>Print or save as PDF</MenuItem></>}</Menu>
        </div>
        {filters.length > 0 && <div className="no-print flex flex-wrap items-center gap-2 px-6 pb-3">{filters.map((f) => <span key={f} className="rounded-md bg-field px-3 py-1.5 text-xs font-medium">{f}</span>)}<Button size="sm" look="redOutline" onClick={() => { setUnits([]); setStatuses([]); }}>Clear filter</Button></div>}
        <Table dense rows={rows.slice(at * size, (at + 1) * size)} rowKey={(r) => r.id} empty="No requests match your search." columns={[...(own ? [requestColumns[0], { head: "Date", cell: (r: RequestDetail) => r.date.slice(0, 10) }, requestColumns[2], ...own.map(([head, cell]) => ({ head, cell }))] : [...requestColumns,
          { head: "Refund ID", className: "hidden 2xl:table-cell", cell: (r: RequestDetail) => r.refundId ?? "-" }, { head: "Refund Value", className: "hidden 2xl:table-cell", cell: (r: RequestDetail) => (r.refundValue ? naira(r.refundValue) : "-") }]),
          { head: "Business Unit", className: own ? "hidden 2xl:table-cell" : undefined, cell: (r) => <Chip>{r.unit}</Chip> }, { head: "Status", cell: (r) => <StatusDot status={r.status} /> },
          { head: <span className="sr-only">Action</span>, className: "text-right", cell: (r) => <span className="inline-flex items-center gap-4 whitespace-nowrap"><Link to={`/requests/${r.id}`} className="font-medium text-brand hover:underline">View Details</Link><button type="button" aria-label={`Delete ${r.id}`} onClick={() => setAsked(r)} className="font-medium text-[#b3261e] hover:underline">Delete</button></span> }]} />
        <Pager page={at} size={size} total={rows.length} onPage={setPage} onSize={setSize} />
      </Card>
      {asked && <Confirm title="Delete Request?" text={`${asked.id} from ${asked.customer} will be removed from this list on this browser only. It stays on the server, and the passenger and other staff can still see it.`} action="Delete" onClose={() => setAsked(null)} onConfirm={async () => { deleted.remove(asked.id); setAsked(null); toast(`${asked.id} was deleted from the list.`); }} />}
    </>
  );
}
