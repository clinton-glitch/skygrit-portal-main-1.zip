import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { PARTNERS } from "../data/partners";
import { above, below } from "../lib/cabins";
import { flat, isFlat, rateNumber } from "../lib/rate";
import { useList, withCurrent } from "../lib/useList";
import type { Policy } from "../types";
import Rate from "./Rate";
import { Button, PlainSelect } from "./ui";

type Cabins = Policy["reprotection"];

/* The operating carrier (OC) can charge extra for an upgrade. The marketing carrier (MC) pays the share set here
   and the passenger pays the rest. */
const passengerPays = (mc: string) => {
  const n = rateNumber(mc);
  if (!Number.isFinite(n)) return "-";
  if (isFlat(mc)) return "Rest of the fee";
  return n <= 100 ? `${Number((100 - n).toFixed(2))}%` : "-";
};

/* A worked example from the first rate in the table. */
function example(up: boolean, rate = "") {
  const n = rateNumber(rate);
  if (!Number.isFinite(n) || (!isFlat(rate) && n > 100)) return "";
  if (up) return isFlat(rate) ? `Example: the MC pays up to ${flat(n)} of the OC's fee, and the passenger pays anything above that.` : `Example: if the OC charges ${flat(100)} and the MC share is ${n}%, the MC pays ${flat(n)} and the passenger pays ${flat(100 - n)}.`;
  return isFlat(rate) ? `Example: the MC refunds ${flat(n)} to the passenger.` : `Example: on a base fare of ${flat(100)} at ${n}%, the MC refunds ${flat(n)} to the passenger.`;
}

const Heading = ({ title, text, note }: { title: string; text: string; note: string }) => <div className="min-w-0 flex-1 basis-64"><h4 className="text-base font-semibold">{title}</h4><p className="mt-1 text-[13px] text-muted">{text}</p>{note && <p className="mt-1 text-[13px] text-muted">{note}</p>}</div>;
const th = "px-3 py-3.5 font-medium first:pl-5", td = "px-3 py-2 first:pl-5", tr = "border-b border-line/70 last:border-0";

/* Upgrades and downgrades for one policy, when our passenger moves to another airline in a different cabin. */
export default function CabinChanges({ cabin, value, onChange }: { cabin: string; value: Cabins; onChange: (next: Partial<Cabins>) => void }) {
  const [added, setAdded] = useState(-1);
  const { upgrades, downgrades } = value;
  const { all: cabins } = useList("Cabin Types");
  const put = (i: number, patch: Partial<Cabins["upgrades"][0]>) => onChange({ upgrades: upgrades.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  if (!cabins) return null;
  const higher = above(cabins, cabin), lower = below(cabins, cabin);

  return (
    <div className="mx-4 mt-5 space-y-5">
      <p className="px-1 text-[13px] text-muted">Cabins from lowest to highest: <span className="font-medium text-ink-2">{cabins.filter((c) => c.active || c.label === cabin).map((c) => c.label).join(", ")}</span>. You can change this order in <Link to="/settings/lists" className="font-medium text-brand hover:underline">Settings, Lists</Link>.</p>
      <section aria-label="Upgrades" className="rounded-lg border border-line bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
          <Heading title="Upgrades" text={higher.length ? "How the extra fee from the operating carrier (OC) is shared with the marketing carrier (MC) when the passenger moves to a higher cabin" : `${cabin} is the highest cabin, so this policy has no upgrades.`} note={example(true, upgrades[0]?.rate)} />
          {higher.length > 0 && <Button size="sm" look="blue" disabled={upgrades.length >= higher.length * PARTNERS.length} onClick={() => { setAdded(upgrades.length); onChange({ upgrades: [...upgrades, { to: higher.length === 1 ? higher[0] : "", partner: "", rate: "" }] }); }}><Plus className="size-4" aria-hidden />Add Upgrade</Button>}
        </div>
        {upgrades.length > 0 && <div className="relative overflow-x-auto border-t border-line"><table className="w-full min-w-[760px] text-left"><thead><tr className="border-b border-line">{["Upgrade From", "Upgrade To", "Airline (OC)", "MC Pays", "Passenger Pays"].map((h) => <th key={h} className={th}>{h}</th>)}<th><span className="sr-only">Remove</span></th></tr></thead>
          <tbody>{upgrades.map((x, i) => <tr key={i} className={tr}>
            <td className={td}>{cabin}</td>
            <td className={td}><PlainSelect autoFocus={i === added} aria-label={`Upgrade to, row ${i + 1}`} className="h-9! min-w-36 px-2.5! pr-8!" placeholder="Select cabin" options={withCurrent(higher, x.to)} value={x.to} onChange={(e) => put(i, { to: e.target.value })} /></td>
            <td className={td}><PlainSelect aria-label={`Upgrade airline, row ${i + 1}`} className="h-9! min-w-40 px-2.5! pr-8!" placeholder="Select airline" options={PARTNERS} value={x.partner} onChange={(e) => put(i, { partner: e.target.value })} /></td>
            <td className={td}><Rate label={`MC pays, row ${i + 1}`} value={x.rate} onChange={(rate) => put(i, { rate })} className="max-w-40" /></td>
            <td className={`${td} font-medium whitespace-nowrap`}>{passengerPays(x.rate)}</td>
            <td className="py-2 pr-4 text-right"><button type="button" aria-label={`Remove upgrade, row ${i + 1}`} onClick={() => { setAdded(-1); onChange({ upgrades: upgrades.filter((_, j) => j !== i) }); }} className="inline-grid size-9 place-items-center rounded-lg text-[#8a9196] hover:bg-[#ffe1e1] hover:text-[#d32f2f]"><Trash2 className="size-4" aria-hidden /></button></td>
          </tr>)}</tbody></table></div>}
        {higher.length > 0 && !upgrades.length && <p className="border-t border-line py-8 text-center text-muted">No upgrades yet. Choose Add Upgrade to create one.</p>}
      </section>

      <section aria-label="Downgrades" className="rounded-lg border border-line bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"><Heading title="Downgrades" text={lower.length ? "How much of the base fare the marketing carrier (MC) refunds when the passenger moves to a lower cabin" : `${cabin} is the lowest cabin, so this policy has no downgrades.`} note={example(false, downgrades[0]?.rate)} />
          {lower.length > 0 && <Button size="sm" look="blue" disabled={lower.every((c) => downgrades.some((x) => x.to === c))} onClick={() => { const left = lower.filter((c) => !downgrades.some((x) => x.to === c)); onChange({ downgrades: [...downgrades, { to: left.length === 1 ? left[0] : "", rate: "" }] }); }}><Plus className="size-4" aria-hidden />Add Downgrade</Button>}</div>
        {downgrades.length > 0 && <div className="relative overflow-x-auto border-t border-line"><table className="w-full min-w-[520px] text-left"><thead><tr className="border-b border-line">{["Downgrade From", "Downgrade To", "MC Refunds Passenger"].map((h) => <th key={h} className={`${th} w-1/3`}>{h}</th>)}<th><span className="sr-only">Remove</span></th></tr></thead>
          <tbody>{downgrades.map((x, i) => <tr key={i} className={tr}><td className={td}>{cabin}</td><td className={td}><PlainSelect aria-label={`Downgrade to, row ${i + 1}`} className="h-9! min-w-36 px-2.5! pr-8!" placeholder="Select cabin" options={withCurrent(lower, x.to)} taken={downgrades.filter((_, j) => j !== i).map((y) => y.to)} value={x.to} onChange={(e) => onChange({ downgrades: downgrades.map((y, j) => (j === i ? { ...y, to: e.target.value } : y)) })} /></td><td className={td}><Rate label={`MC refunds, row ${i + 1}`} value={x.rate} onChange={(rate) => onChange({ downgrades: downgrades.map((y, j) => (j === i ? { ...y, rate } : y)) })} className="max-w-40" /></td><td className="py-2 pr-4 text-right"><button type="button" aria-label={`Remove downgrade, row ${i + 1}`} onClick={() => onChange({ downgrades: downgrades.filter((_, j) => j !== i) })} className="inline-grid size-9 place-items-center rounded-lg text-[#8a9196] hover:bg-[#ffe1e1] hover:text-[#d32f2f]"><Trash2 className="size-4" aria-hidden /></button></td></tr>)}</tbody></table></div>}
        {lower.length > 0 && !downgrades.length && <p className="border-t border-line py-8 text-center text-muted">No downgrades yet. Choose Add Downgrade to create one.</p>}
      </section>
    </div>
  );
}
