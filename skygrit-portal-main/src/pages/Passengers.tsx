import { useState } from "react";
import { CircleAlert, CircleCheck, EllipsisVertical, FileSpreadsheet, Upload } from "lucide-react";
import ListToolbar from "../components/ListToolbar";
import { useToast } from "../components/toast";
import { Button, Card, Chip, Confirm, FormError, Info, Loading, Menu, MenuItem, Modal, ModalActions, PageHeader, Pager, Table } from "../components/ui";
import { api } from "../lib/api";
import { COLUMNS, DISRUPTIONS, EXAMPLE, readPassengers } from "../lib/csv";
import type { NewPassenger, RowError } from "../lib/csv";
import { downloadCsv } from "../lib/format";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { ListItem, Passenger } from "../types";

const SHOWN = 50; // errors listed on screen; the rest are in the download
const people = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "passenger" : "passengers"}`;

function UploadModal({ onClose, onSaved }: { onClose: () => void; onSaved: (m: string) => void }) {
  const { data: lists } = useData<ListItem[]>("/lists");
  const { busy, error, save } = useSave();
  const [name, setName] = useState("");
  const [problem, setProblem] = useState("");
  const [errors, setErrors] = useState<RowError[]>([]);
  const [ready, setReady] = useState<NewPassenger[]>([]);

  async function pick(file?: File) {
    if (!file || !lists) return;
    setName(file.name); setErrors([]); setReady([]); setProblem("");
    if (!/\.csv$/i.test(file.name)) return setProblem("Please choose a CSV file. In Excel, use Save As and pick CSV.");
    if (file.size > 5 * 1048576) return setProblem("This file is bigger than 5 MB. Split it into smaller files.");
    const found = readPassengers(await file.text(), lists);
    setErrors(found.errors); setReady(found.passengers);
  }
  const submit = () => save(async () => { const { added, updated } = await api.post<{ added: number; updated: number }>("/passengers/upload", { passengers: ready }); onSaved(updated ? `${people(added)} added and ${people(updated)} updated.` : `${people(added)} added.`); });

  return (
    <Modal title="Upload Disrupted Passengers" sub="Passengers on this list can sign in to the passenger app" onClose={onClose}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-field px-4 py-3"><p className="text-[13px] text-ink-2">Start from the template so the headings match.</p><button type="button" onClick={() => downloadCsv("disrupted-passengers-template", COLUMNS, [EXAMPLE])} className="font-medium text-brand hover:underline">Download template</button></div>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files[0]); }} className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-[#c3c9ce] px-4 py-8 text-center hover:border-brand has-focus-visible:outline-2 has-focus-visible:outline-brand">
        <input type="file" accept=".csv" aria-label="Passenger file" disabled={!lists} className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        {name ? <FileSpreadsheet className="size-7 text-brand" aria-hidden /> : <Upload className="size-7 text-brand" aria-hidden />}
        <span className="max-w-full font-semibold break-words text-brand">{name || "Choose a file or drop it here"}</span>
        <span className="text-xs text-muted">{name ? "Choose another file to replace it" : "CSV, up to 5,000 passengers and 5 MB"}</span>
      </label>
      <div role="status">
        {ready.length > 0 && <p className="mt-4 flex gap-2.5 rounded-lg bg-[#e9fbef] px-4 py-3 text-[#0b5a28]"><CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />{people(ready.length)} ready to upload. No problems found.</p>}
      </div>
      <FormError>{problem || error}</FormError>
      {errors.length > 0 && (
        <div role="alert" className="mt-4 rounded-lg border border-[#f3c5c5] bg-red-50">
          <p className="flex gap-2.5 px-4 pt-3 font-semibold text-[#b3261e]"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{errors.length === 1 ? "1 row needs fixing" : `${errors.length} rows need fixing`}</p>
          <p className="px-4 pt-1 text-[13px] text-ink-2">Nothing was saved. Fix the file and choose it again.</p>
          <ul tabIndex={0} aria-label="Problems in the file" className="mt-2 max-h-52 divide-y divide-[#f3c5c5] overflow-y-auto border-t border-[#f3c5c5] text-[13px]">{errors.slice(0, SHOWN).map((x) => <li key={x.row} className="flex gap-3 px-4 py-2.5"><span className="w-14 shrink-0 font-semibold">Row {x.row}</span><span className="min-w-0 break-words">{x.message}</span></li>)}</ul>
          <div className="flex items-center justify-between gap-3 border-t border-[#f3c5c5] px-4 py-2.5 text-[13px]"><span>{errors.length > SHOWN ? `Showing the first ${SHOWN}` : ""}</span><button type="button" onClick={() => downloadCsv("passenger-upload-problems", ["Row", "Problem"], errors.map((x) => [x.row, x.message]))} className="font-medium text-brand hover:underline">Download this list</button></div>
        </div>
      )}
      <ModalActions onCancel={onClose}><Button look="primary" size="lg" busy={busy} disabled={!ready.length} onClick={submit}>{ready.length ? `Upload ${people(ready.length)}` : "Upload"}</Button></ModalActions>
    </Modal>
  );
}

function DetailsModal({ p, onClose }: { p: Passenger; onClose: () => void }) {
  return (
    <Modal title={`${p.first} ${p.last}`} sub={`PNR ${p.pnr}`} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-5">
        <Info label="Flight">{p.flight}</Info><Info label="Route">{p.from} to {p.to}</Info>
        <Info label="Scheduled Departure">{p.departs}</Info><Info label="Disruption">{p.disruption}</Info>
        <Info label="Ticket Number">{p.ticket || "Not given"}</Info><Info label="Cabin">{p.cabin || "Not given"}</Info>
        <Info label="Ticket Class">{p.ticketClass || "Not given"}</Info><Info label="Access"><Chip>{p.status}</Chip></Info>
        <Info label="Email">{p.email || "Not given"}</Info><Info label="Phone">{p.phone || "Not given"}</Info>
      </dl>
      {!p.email && <p className="mt-5 rounded-lg bg-[#fff8c9] px-4 py-3 text-[13px] text-[#7a4a00]">This passenger can sign in, but can't submit a request until they have an email address. We send the confirmation code there.</p>}
    </Modal>
  );
}

export default function Passengers() {
  const toast = useToast();
  const { data, error, reload } = useData<Passenger[]>("/passengers");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [uploading, setUploading] = useState(false);
  const [open, setOpen] = useState<Passenger | null>(null);
  const [stop, setStop] = useState<Passenger | null>(null);
  if (!data) return <Loading error={error} retry={reload} />;

  const kinds = Object.values(DISRUPTIONS);
  const q = search.trim().toLowerCase();
  const byKind = picked.filter((p) => kinds.includes(p)), byStatus = picked.filter((p) => ["Active", "Inactive"].includes(p));
  const rows = data.filter((p) => (!q || `${p.first} ${p.last} ${p.pnr} ${p.flight} ${p.ticket}`.toLowerCase().includes(q)) && (!byKind.length || byKind.includes(p.disruption)) && (!byStatus.length || byStatus.includes(p.status)));
  const at = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1));
  const setStatus = (p: Passenger, status: Passenger["status"]) => api.put(`/passengers/${p.id}`, { status }).then(() => { setStop(null); toast(status === "Active" ? `${p.first} ${p.last} can sign in again.` : `${p.first} ${p.last} can no longer sign in.`); return reload(); }, (e: Error) => { setStop(null); toast(e.message, true); });

  return (
    <>
      <PageHeader title="Disrupted Passengers" sub="Only passengers on this list can sign in to the passenger app"><Button look="primary" onClick={() => setUploading(true)}><Upload className="size-4" aria-hidden />Upload Passengers</Button></PageHeader>
      <Card>
        <ListToolbar search={search} onSearch={(v) => { setSearch(v); setPage(0); }} placeholder="Search by name, PNR or flight" filters={{ Disruption: kinds, Access: ["Active", "Inactive"] }} picked={picked} onPick={(v) => { setPicked(v); setPage(0); }} onRefresh={reload}
          onCsv={() => downloadCsv("disrupted-passengers", ["PNR", "First Name", "Last Name", "Flight", "From", "To", "Scheduled Departure", "Disruption", "Email", "Phone", "Access"], rows.map((p) => [p.pnr, p.first, p.last, p.flight, p.from, p.to, p.departs, p.disruption, p.email, p.phone, p.status]))} />
        <Table dense rows={rows.slice(at * size, (at + 1) * size)} rowKey={(p) => p.id} empty={data.length ? "No passengers match your search." : "No passengers yet. Upload a file to give passengers access."} columns={[
          { head: "PNR", cell: (p) => <button type="button" onClick={() => setOpen(p)} className="font-medium text-brand hover:underline">{p.pnr}</button> },
          { head: "Passenger", cell: (p) => <span className="block max-w-56 truncate" title={`${p.first} ${p.last}`}>{p.first} {p.last}</span> },
          { head: "Flight", cell: (p) => p.flight }, { head: "Route", cell: (p) => `${p.from} to ${p.to}` }, { head: "Departure", cell: (p) => p.departs }, { head: "Disruption", cell: (p) => p.disruption }, { head: "Access", cell: (p) => <Chip>{p.status}</Chip> },
          { head: <span className="sr-only">Actions</span>, className: "text-right", cell: (p) => <Menu label={`Actions for ${p.first} ${p.last}, ${p.pnr}`} trigger={<span className="block rounded p-1.5 hover:bg-line"><EllipsisVertical className="size-4" /></span>}>{(close) => <><MenuItem onClick={() => { close(); setOpen(p); }}>View details</MenuItem>{p.status === "Active" ? <MenuItem danger onClick={() => { close(); setStop(p); }}>Stop access</MenuItem> : <MenuItem onClick={() => { close(); void setStatus(p, "Active"); }}>Give access again</MenuItem>}</>}</Menu> }]} />
        <Pager page={at} size={size} total={rows.length} onPage={setPage} onSize={setSize} />
      </Card>
      {uploading && <UploadModal onClose={() => setUploading(false)} onSaved={(m) => { setUploading(false); toast(m); void reload(); }} />}
      {open && <DetailsModal p={open} onClose={() => setOpen(null)} />}
      {stop && <Confirm title="Stop this passenger's access?" text={`${stop.first} ${stop.last} (${stop.pnr}) will be signed out of the passenger app straight away. You can give access again later.`} action="Stop access" onClose={() => setStop(null)} onConfirm={() => setStatus(stop, "Inactive")} />}
    </>
  );
}
