import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import { api } from "../lib/api";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { ListItem } from "../types";
import { useToast } from "./toast";
import { Button, Card, CardTitle, Chip, FormError, Input, Loading, Modal, ModalActions, Select, Toggle } from "./ui";

/* The choices offered in dropdowns. Only ticket classes and cabins need a short code from staff. */
const LISTS: { name: string; one: string; text: string; code?: string; example: string }[] = [
  { name: "Ticket Classes", one: "Ticket Class", text: "Used on tickets, in policies and in passenger uploads", code: "e.g. Y", example: "e.g. Yanky" },
  { name: "Cabin Types", one: "Cabin Type", text: "The highest cabin is at the top. Moving a passenger to a cabin above is an upgrade, and to one below is a downgrade.", example: "e.g. Premium Economy" },
  { name: "Refund Reasons", one: "Refund Reason", text: "What passengers can choose when they ask for a refund, once a policy sets what the reason pays", example: "e.g. Visa refused" },
  { name: "Notification Categories", one: "Notification Category", text: "Used to group message templates", example: "e.g. Flight updates" },
];
const codeFrom = (label: string) => label.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");

function ItemModal({ spec, item, all, onClose, onSaved }: { spec: (typeof LISTS)[0]; item?: ListItem; all: ListItem[]; onClose: () => void; onSaved: (m: string) => void }) {
  const { busy, error, save } = useSave();
  const [label, setLabel] = useState(item?.label ?? "");
  const [code, setCode] = useState(item?.code ?? "");
  /* A new cabin needs a place, because its level decides upgrades and downgrades. */
  const cabins = spec.name === "Cabin Types" ? all.filter((x) => x.list === spec.name).sort((a, b) => a.order - b.order) : [];
  const [place, setPlace] = useState("");
  const places = cabins.length ? [`Lowest, below ${cabins[0].label}`, ...cabins.map((c, i) => (i === cabins.length - 1 ? `Highest, above ${c.label}` : `Between ${c.label} and ${cabins[i + 1].label}`))] : [];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(async () => {
      const name = label.trim(), short = item?.code ?? (spec.code ? code.trim().toUpperCase() : codeFrom(label));
      const others = all.filter((x) => x.list === spec.name && x.id !== item?.id);
      if (!name) throw new Error("Please enter a name.");
      if (!/^[A-Z0-9_-]{1,32}$/.test(short)) throw new Error("The code can use letters, numbers and dashes, up to 32.");
      if (others.some((x) => x.label.toLowerCase() === name.toLowerCase())) throw new Error(`"${name}" is already in this list.`);
      if (others.some((x) => x.code === short)) throw new Error(`The code ${short} is already used in this list.`);
      if (item) await api.put(`/lists/${item.id}`, { label: name });
      else {
        const made = await api.post<ListItem>("/lists", { list: spec.name, label: name, code: short, active: true, order: others.length + 1 });
        if (cabins.length) await api.post("/lists/order", { ids: [...cabins.slice(0, places.indexOf(place)), made, ...cabins.slice(places.indexOf(place))].map((c) => c.id) });
      }
      onSaved(item ? "Your change was saved." : `${name} was added.`);
    });
  };
  return (
    <Modal title={`${item ? "Rename" : "Add"} ${spec.one}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Input label="Name" required autoFocus maxLength={60} placeholder={spec.example} value={label} onChange={(e) => setLabel(e.target.value)} />
        {spec.code && <Input label="Code" required maxLength={32} placeholder={spec.code} disabled={!!item} value={code} onChange={(e) => setCode(e.target.value)} hint={item ? "A code can't be changed once it's in use." : "The short code printed on tickets and used in passenger files."} />}
        {!item && places.length > 0 && <Select label="Level" required placeholder="Where does this cabin rank?" options={[...places].reverse()} value={place} onChange={(e) => setPlace(e.target.value)} hint="This decides what counts as an upgrade or a downgrade." />}
        <FormError>{error}</FormError>
        <ModalActions onCancel={onClose}><Button type="submit" look="primary" size="lg" busy={busy}>{item ? "Save" : "Add"}</Button></ModalActions>
      </form>
    </Modal>
  );
}

export default function ListsSettings() {
  const toast = useToast();
  const { data, setData, error, reload } = useData<ListItem[]>("/lists");
  const [moving, setMoving] = useState(false);
  const [edit, setEdit] = useState<{ spec: (typeof LISTS)[0]; item?: ListItem } | null>(null);
  if (!data) return <Loading error={error} retry={reload} />;
  const flip = (x: ListItem, active: boolean) => api.put(`/lists/${x.id}`, { active }).then(() => { toast(active ? `${x.label} can be chosen again.` : `${x.label} can no longer be chosen.`); return reload(); }, (e: Error) => toast(e.message, true));
  const move = (items: ListItem[], i: number, by: 1 | -1) => {
    const ids = items.map((x) => x.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    setMoving(true);
    return api.post<ListItem[]>("/lists/order", { ids }).then((next) => { setData(next); toast(`${items[i].label} is now ${by > 0 ? "above" : "below"} ${items[i + by].label}.`); }, (e: Error) => toast(e.message, true)).finally(() => setMoving(false));
  };
  return (
    <>
      <p className="mb-5 text-muted">These are the choices offered in dropdowns. Turn one off to stop it being used for anything new. Records that already use it stay as they are.</p>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {LISTS.map((spec) => {
          const items = data.filter((x) => x.list === spec.name).sort((a, b) => a.order - b.order);
          const ranked = spec.name === "Cabin Types";
          return (
            <Card key={spec.name}>
              <CardTitle action={<Button size="sm" look="blue" aria-label={`Add ${spec.one}`} onClick={() => setEdit({ spec })}><Plus className="size-4" aria-hidden />Add</Button>}>{spec.name}</CardTitle>
              <p className="px-6 pt-3 text-[13px] text-muted">{spec.text}</p>
              <ul className="py-2">{(ranked ? [...items].reverse() : items).map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-6 py-2.5">
                  <span className={`min-w-0 flex-1 font-medium break-words ${x.active ? "" : "text-muted"}`}>{x.label}{spec.code && <span className="ml-2 text-[13px] font-normal text-muted">{x.code}</span>}{ranked && <span className="block text-[13px] font-normal text-muted">Level {x.order}{x.order === items.length ? ", highest" : x.order === 1 ? ", lowest" : ""}</span>}</span>
                  {!x.active && <Chip>Inactive</Chip>}
                  {ranked && <span className="flex">{([[1, "up", ArrowUp], [-1, "down", ArrowDown]] as const).map(([by, way, Icon]) => <button key={way} type="button" aria-label={`Move ${x.label} ${way}`} disabled={moving || !items[items.indexOf(x) + by]} onClick={() => move(items, items.indexOf(x), by)} className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-field disabled:opacity-30"><Icon className="size-4" aria-hidden /></button>)}</span>}
                  <button type="button" aria-label={`Rename ${x.label}`} onClick={() => setEdit({ spec, item: x })} className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-field"><Pencil className="size-4" aria-hidden /></button>
                  <Toggle label={`${x.label} can be chosen`} on={x.active} onChange={(v) => flip(x, v)} />
                </li>))}</ul>
              {!items.length && <p className="px-6 pb-6 text-muted">Nothing here yet. Choose Add to create the first one.</p>}
            </Card>
          );
        })}
      </div>
      {edit && <ItemModal spec={edit.spec} item={edit.item} all={data} onClose={() => setEdit(null)} onSaved={(m) => { setEdit(null); toast(m); void reload(); }} />}
    </>
  );
}
