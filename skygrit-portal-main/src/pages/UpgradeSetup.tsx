import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Rate from "../components/Rate";
import { useToast } from "../components/toast";
import { BackLink, Button, Card, FormError, Loading, PageHeader, PlainSelect } from "../components/ui";
import { PARTNERS } from "../data/partners";
import { api } from "../lib/api";
import { SYMBOL, checkRate, flat, isFlat, rateNumber } from "../lib/rate";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";

interface Setup { id: string; rows: string[][] }
const CABINS = ["Economy Class", "Business Class", "First Class"];

/* Cabins above this one. An upgrade can only go to one of these. */
const above = (cabin: string) => (cabin ? CABINS.slice(CABINS.indexOf(cabin) + 1) : CABINS.slice(1));
/* On an upgrade the operating carrier (OC) can charge an extra fee. The marketing carrier (MC) absorbs the share
   set here and the passenger pays the rest. */
const passengerPays = (mc: string) => {
  const n = rateNumber(mc);
  if (!Number.isFinite(n)) return "-";
  if (isFlat(mc)) return "Rest of the fee";
  return n <= 100 ? `${Number((100 - n).toFixed(2))}%` : "-";
};

/* A worked example under the heading, from the first rate in the table. */
function example(up: boolean, rate = "") {
  const n = rateNumber(rate);
  if (!Number.isFinite(n) || (!isFlat(rate) && n > 100)) return "";
  if (up) return isFlat(rate) ? `Example: the MC pays up to ${flat(n)} of the OC's fee, and the passenger pays anything above that.` : `Example: if the OC charges ${flat(100)} and the MC share is ${n}%, the MC pays ${flat(n)} and the passenger pays ${flat(100 - n)}.`;
  return isFlat(rate) ? `Example: the MC refunds ${flat(n)} to the passenger.` : `Example: on a base fare of ${flat(100)} at ${n}%, the MC refunds ${flat(n)} to the passenger.`;
}

/* Every route up (3) can be set once for each partner. */
const MOST = 3 * PARTNERS.length;

function Section({ kind, setup }: { kind: "Upgrade" | "Downgrade"; setup: Setup }) {
  const toast = useToast();
  const { busy, error, save } = useSave();
  const [saved, setSaved] = useState(setup.rows);
  const [rows, setRows] = useState(setup.rows);
  const [added, setAdded] = useState(-1);
  const up = kind === "Upgrade";
  const put = (i: number, j: number, v: string) => setRows(rows.map((r, k) => (k === i ? r.map((x, l) => (l === j ? v : x)) : r)));
  /* Changing the starting cabin can rule out the chosen destination, so correct it straight away. */
  const putFrom = (i: number, from: string) => setRows(rows.map((r, k) => {
    if (k !== i) return r;
    const up = above(from);
    return [from, up.includes(r[1]) ? r[1] : up.length === 1 ? up[0] : "", r[2], r[3]];
  }));
  const heads = [`${kind} From`, `${kind} To`, ...(up ? ["Partner", "MC Pays", "Passenger Pays"] : ["MC Refunds Passenger"])];

  const submit = () => save(async () => {
    const seen = new Set<string>();
    for (const [from, to, fare, partner] of rows) {
      if (up && (!from || !to || !partner)) throw new Error("Please choose the cabins and partner for every upgrade, or remove the empty row.");
      if (up && !above(from).includes(to)) throw new Error(`An upgrade must go to a higher cabin. Please change "${from} to ${to}".`);
      const id = `${from} to ${to}${up ? ` with ${partner}` : ""}`;
      checkRate(fare, id);
      if (seen.has(id)) throw new Error(`"${id}" is listed twice. Please change or remove one.`);
      seen.add(id);
    }
    const clean = rows.map((r) => r.map((x, j) => (j === 2 ? checkRate(x, kind) : x)));
    await api.put(`/settings/${setup.id}`, { rows: clean });
    setRows(clean); setSaved(clean); setAdded(-1); toast(`${kind} setup saved.`);
  });

  return (
    <Card className="bg-[#fafbfc] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold">{kind} Setup</h2><p className="mt-1 text-[13px] text-muted">{up ? "How the operating carrier's extra fee is shared when a passenger moves to a higher cabin" : "How much of the base fare the marketing carrier refunds when a passenger moves to a lower cabin"}</p>{example(up, rows[0]?.[2]) && <p className="mt-1 text-[13px] text-muted">{example(up, rows[0][2])}</p>}</div>
        {up && <Button size="sm" look="blue" disabled={rows.length >= MOST} onClick={() => { setAdded(rows.length); setRows([...rows, ["", "", "", ""]]); }}><Plus className="size-4" aria-hidden />Add Upgrade</Button>}</div>
      <div className="relative mt-4 overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead><tr className="border-b border-line">{heads.map((h) => <th key={h} className={`py-3 pr-5 font-medium text-ink-2 ${up ? "w-1/5" : "w-1/4"}`}>{h}</th>)}{up ? <th><span className="sr-only">Remove</span></th> : <th aria-hidden />}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line/70">
          {up ? <>
            <td className="py-2.5 pr-5"><PlainSelect autoFocus={i === added} aria-label={`${heads[0]}, row ${i + 1}`} className="h-10!" placeholder="Select cabin" options={CABINS.slice(0, -1)} value={r[0]} onChange={(e) => putFrom(i, e.target.value)} /></td>
            <td className="py-2.5 pr-5"><PlainSelect aria-label={`${heads[1]}, row ${i + 1}`} className="h-10!" placeholder="Select cabin" options={above(r[0])} disabled={!r[0]} value={r[1]} onChange={(e) => put(i, 1, e.target.value)} /></td>
          </> : [0, 1].map((j) => <td key={j} className="py-2.5 pr-5">{r[j]}</td>)}
          {up ? <><td className="py-2.5 pr-5"><PlainSelect aria-label={`Partner, row ${i + 1}`} className="h-10!" placeholder="Select partner" options={PARTNERS} value={r[3]} onChange={(e) => put(i, 3, e.target.value)} /></td>
            <td className="py-2.5 pr-5"><Rate label={`${up ? "MC pays" : "MC refunds"}, row ${i + 1}`} value={r[2]} onChange={(v) => put(i, 2, v)} className="h-10! max-w-44" /></td>
            <td className="py-2.5 pr-5 font-medium">{passengerPays(r[2])}</td>
            <td className="py-2.5"><button type="button" aria-label={`Remove upgrade, row ${i + 1}`} onClick={() => { setAdded(-1); setRows(rows.filter((_, k) => k !== i)); }} className="grid size-10 place-items-center rounded-lg text-[#8a9196] hover:bg-[#ffe1e1] hover:text-[#d32f2f]"><Trash2 className="size-4" aria-hidden /></button></td></> : <><td className="py-2.5 pr-5"><Rate label={`${up ? "MC pays" : "MC refunds"}, row ${i + 1}`} value={r[2]} onChange={(v) => put(i, 2, v)} className="h-10! max-w-44" /></td><td /></>}
        </tr>)}</tbody></table></div>
      {rows.length === 0 && <p className="py-8 text-center text-muted">No upgrades yet. Choose Add Upgrade to create one.</p>}
      <FormError>{error}</FormError>
      <div className="mt-6 flex justify-end gap-3"><Button onClick={() => { setRows(saved); setAdded(-1); }}>Cancel</Button><Button look="primary" busy={busy} onClick={submit}>Save Changes</Button></div>
    </Card>
  );
}

export default function UpgradeSetup() {
  const { data, error, reload } = useData<Setup[]>("/settings");
  const get = (id: string) => data?.find((s) => s.id === id);
  return (
    <>
      <PageHeader title="Upgrade and Downgrade Setup" sub={`Who pays when a passenger changes cabin. MC is the marketing carrier and OC is the operating carrier. Set each rate as a percentage (%) or a flat amount (${SYMBOL}).`}><BackLink to="/policies" /></PageHeader>
      {data ? <div className="space-y-6"><Section kind="Upgrade" setup={get("upgrade")!} /><Section kind="Downgrade" setup={get("downgrade")!} /></div> : <Loading error={error} retry={reload} />}
    </>
  );
}
