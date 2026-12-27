import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useToast } from "../components/toast";
import { BackLink, Button, Card, FormError, Loading, PageHeader, PlainSelect } from "../components/ui";
import { api } from "../lib/api";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";

interface Setup { id: string; rows: string[][] }
const CABINS = ["Economy Class", "Business Class", "First Class"];
const PARTNERS = ["Air Peace", "Ibom Air", "ValueJet"];

/* Cabins above this one. An upgrade can only go to one of these. */
const above = (cabin: string) => (cabin ? CABINS.slice(CABINS.indexOf(cabin) + 1) : CABINS.slice(1));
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
  const heads = [`${kind} From`, `${kind} To`, "Base Fare", ...(up ? ["Partner"] : [])];

  const submit = () => save(async () => {
    const seen = new Set<string>();
    for (const [from, to, fare, partner] of rows) {
      if (up && (!from || !to || !partner)) throw new Error("Please choose the cabins and partner for every upgrade, or remove the empty row.");
      if (up && !above(from).includes(to)) throw new Error(`An upgrade must go to a higher cabin. Please change "${from} to ${to}".`);
      const n = Number(fare.replace("%", ""));
      if (!fare.trim() || !Number.isFinite(n) || n < 0 || n > 100) throw new Error("Base fare must be between 0% and 100%.");
      const id = `${from} to ${to}${up ? ` with ${partner}` : ""}`;
      if (seen.has(id)) throw new Error(`"${id}" is listed twice. Please change or remove one.`);
      seen.add(id);
    }
    const clean = rows.map((r) => r.map((x, j) => (j === 2 ? `${Number(x.replace("%", ""))}%` : x)));
    await api.put(`/settings/${setup.id}`, { rows: clean });
    setRows(clean); setSaved(clean); setAdded(-1); toast(`${kind} setup saved.`);
  });

  return (
    <Card className="bg-[#fafbfc] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold">{kind} Setup</h2>{up && <p className="mt-1 text-[13px] text-muted">An upgrade always goes to a higher cabin: Economy, then Business, then First</p>}</div>
        {up && <Button size="sm" look="blue" disabled={rows.length >= MOST} onClick={() => { setAdded(rows.length); setRows([...rows, ["", "", "", ""]]); }}><Plus className="size-4" aria-hidden />Add Upgrade</Button>}</div>
      <div className="relative mt-4 overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="border-b border-line">{heads.map((h) => <th key={h} className="w-1/4 py-3 pr-5 font-medium text-ink-2">{h}</th>)}{up ? <th><span className="sr-only">Remove</span></th> : <th aria-hidden />}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line/70">
          {up ? <>
            <td className="py-2.5 pr-5"><PlainSelect autoFocus={i === added} aria-label={`${heads[0]}, row ${i + 1}`} className="h-10!" placeholder="Select cabin" options={CABINS.slice(0, -1)} value={r[0]} onChange={(e) => putFrom(i, e.target.value)} /></td>
            <td className="py-2.5 pr-5"><PlainSelect aria-label={`${heads[1]}, row ${i + 1}`} className="h-10!" placeholder="Select cabin" options={above(r[0])} disabled={!r[0]} value={r[1]} onChange={(e) => put(i, 1, e.target.value)} /></td>
          </> : [0, 1].map((j) => <td key={j} className="py-2.5 pr-5">{r[j]}</td>)}
          <td className="py-2.5 pr-5"><input aria-label={`Base fare, row ${i + 1}`} placeholder={up ? "e.g. 40%" : undefined} value={r[2]} onChange={(e) => put(i, 2, e.target.value)} className="h-10 w-full max-w-44 rounded-lg border border-[#d9dde1] bg-white px-3 focus:border-brand focus:outline-none" /></td>
          {up ? <><td className="py-2.5 pr-3"><PlainSelect aria-label={`Partner, row ${i + 1}`} className="h-10!" placeholder="Select partner" options={PARTNERS} value={r[3]} onChange={(e) => put(i, 3, e.target.value)} /></td>
            <td className="py-2.5"><button type="button" aria-label={`Remove upgrade, row ${i + 1}`} onClick={() => { setAdded(-1); setRows(rows.filter((_, k) => k !== i)); }} className="grid size-10 place-items-center rounded-lg text-[#8a9196] hover:bg-[#ffe1e1] hover:text-[#d32f2f]"><Trash2 className="size-4" aria-hidden /></button></td></> : <td />}
        </tr>)}</tbody></table></div>
      {rows.length === 0 && <p className="py-8 text-center text-muted">No upgrades yet. Choose Add Upgrade to create one.</p>}
      <FormError>{error}</FormError>
      <div className="mt-6 flex justify-end gap-3"><Button onClick={() => { setRows(saved); setAdded(-1); }}>Cancel</Button><Button look="primary" busy={busy} onClick={submit}>Save Changes</Button></div>
    </Card>
  );
}

/* The two shares always add up to 100%, so staff only set one of them. */
function Sharing({ setup }: { setup: Setup }) {
  const toast = useToast();
  const { busy, error, save } = useSave();
  const [saved, setSaved] = useState(setup.rows);
  const [rows, setRows] = useState(setup.rows);
  const num = (v: string) => (v.trim() ? Number(v.replace("%", "")) : NaN);
  const good = (n: number) => n >= 0 && n <= 100;
  const submit = () => save(async () => {
    if (!rows.every((r) => good(num(r[1])))) throw new Error("Each share must be between 0% and 100%.");
    const clean = rows.map(([cabin, mc, oc]) => [cabin, `${num(mc)}%`, oc]);
    await api.put(`/settings/${setup.id}`, { rows: clean });
    setRows(clean); setSaved(clean); toast("Fare sharing saved.");
  });
  return (
    <Card className="bg-[#fafbfc] p-6"><h2 className="text-base font-semibold">Same Cabin Fare Sharing</h2><p className="mt-1 text-[13px] text-muted">How the base fare is split when a passenger moves to a partner airline in the same cabin</p>
      <div className="relative mt-4 overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="border-b border-line">{["Cabin", "Marketing Carrier (MC)", "Operating Carrier (OC)"].map((h) => <th key={h} className="w-1/4 py-3 pr-5 font-medium text-ink-2">{h}</th>)}<th aria-hidden /></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r[0]} className="border-b border-line/70"><td className="py-2.5 pr-5">{r[0]}</td>
          <td className="py-2.5 pr-5"><input aria-label={`Marketing carrier share, ${r[0]}`} value={r[1]} onChange={(e) => { const n = num(e.target.value); setRows(rows.map((x, k) => (k === i ? [x[0], e.target.value, good(n) ? `${Number((100 - n).toFixed(2))}%` : "-"] : x))); }} className="h-10 w-full max-w-44 rounded-lg border border-[#d9dde1] bg-white px-3 focus:border-brand focus:outline-none" /></td>
          <td className="py-2.5 pr-5 font-medium">{r[2]}</td><td /></tr>)}</tbody></table></div>
      <FormError>{error}</FormError>
      <div className="mt-6 flex justify-end gap-3"><Button onClick={() => setRows(saved)}>Cancel</Button><Button look="primary" busy={busy} onClick={submit}>Save Changes</Button></div>
    </Card>
  );
}

export default function UpgradeSetup() {
  const { data, error, reload } = useData<Setup[]>("/settings");
  const get = (id: string) => data?.find((s) => s.id === id);
  return (
    <>
      <PageHeader title="Upgrade and Downgrade Setup" sub="Passenger Fee Sharing"><BackLink to="/policies" /></PageHeader>
      {data ? <div className="space-y-6"><Sharing setup={get("sharing")!} /><Section kind="Upgrade" setup={get("upgrade")!} /><Section kind="Downgrade" setup={get("downgrade")!} /></div> : <Loading error={error} retry={reload} />}
    </>
  );
}
