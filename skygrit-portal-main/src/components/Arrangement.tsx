import { useState } from "react";
import type { FormEvent } from "react";
import { ARRANGE, HANDLERS, HANDLER_LIST, checkArranged, fieldsFor, showArranged } from "../data/arrangements";
import type { Arranged } from "../data/arrangements";
import { api } from "../lib/api";
import { useList, withCurrent } from "../lib/useList";
import { useSave } from "../lib/useSave";
import type { RequestDetail } from "../types";
import { Button, Card, CardTitle, FormError, Info, Input, Modal, ModalActions, Select, TextArea } from "./ui";

interface Props { request: RequestDetail; onClose: () => void; onDone: (r: RequestDetail, message: string) => void }

/* Approved requests are handed to whoever carries them out: a payment provider, a hotel or the airline's own team. */
export function StartModal({ request: r, onClose, onDone }: Props) {
  const { busy, error, save } = useSave();
  const [f, setF] = useState({ handler: HANDLERS[r.type] ?? HANDLER_LIST[3], reference: "", note: "" });
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => onDone(await api.post<RequestDetail>(`/requests/${r.id}/process`, f), `${r.id} is now being processed.`)); };
  return (
    <Modal title="Start processing" sub="The passenger will see that their request is being arranged" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Select label="Who is arranging it?" required options={HANDLER_LIST} value={f.handler} onChange={(e) => setF({ ...f, handler: e.target.value })} />
        <Input label="Their reference (optional)" maxLength={60} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} hint="The job or booking number they gave you" />
        <TextArea label="Note for your team (optional)" rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        <FormError>{error}</FormError>
        <ModalActions onCancel={onClose}><Button type="submit" look="primary" size="lg" busy={busy}>Start processing</Button></ModalActions>
      </form>
    </Modal>
  );
}

function ArrangeFields({ type, value, onChange }: { type: string; value: Arranged; onChange: (f: Arranged) => void }) {
  const { active: cabins } = useList("Cabin Types");
  return (
    <div className="grid gap-5 sm:grid-cols-2">{fieldsFor(type, value).map((x) => {
      const label = x.optional ? `${x.label} (optional)` : x.label;
      const shared = { label, required: !x.optional, hint: x.hint, value: value[x.key] ?? "" };
      const put = (v: string) => onChange({ ...value, [x.key]: v });
      return x.options ? <Select key={x.key} {...shared} placeholder="Select" options={x.key === "cabin" ? withCurrent(cabins, shared.value) : x.options} onChange={(e) => put(e.target.value)} />
        : <Input key={x.key} {...shared} type={x.type === "money" ? "number" : x.type ?? "text"} min={x.type === "money" ? 0 : x.type === "number" ? 1 : undefined} maxLength={x.max} onChange={(e) => put(e.target.value)} />;
    })}</div>
  );
}

export function CompleteModal({ request: r, onClose, onDone }: Props) {
  const { busy, error, save } = useSave();
  const [ok, setOk] = useState(true);
  const [f, setF] = useState<Arranged>(r.arranged ?? {});
  const [note, setNote] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(async () => {
      if (!ok && !note.trim()) throw new Error("Please tell the passenger why it couldn't be completed.");
      const body = ok ? { outcome: "Completed", arranged: checkArranged(r.type, f) } : { outcome: "Failed", note: note.trim() };
      onDone(await api.post<RequestDetail>(`/requests/${r.id}/complete`, body), ok ? `${r.id} is complete.` : `${r.id} was marked as not completed.`);
    });
  };
  return (
    <Modal title="Finish this request" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <fieldset><legend className="mb-2 font-medium">What happened?</legend>
          <div className="grid gap-3 sm:grid-cols-2">{([[true, "It was completed"], [false, "It couldn't be completed"]] as const).map(([v, text]) => (
            <label key={text} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-4 py-3 font-medium ${ok === v ? "border-brand bg-brand-soft ring-1 ring-brand" : "border-[#d9dde1] hover:bg-field"}`}><input type="radio" name="outcome" checked={ok === v} onChange={() => setOk(v)} className="size-4 accent-brand" />{text}</label>))}</div>
        </fieldset>
        {ok ? <><p className="text-[13px] text-muted">Record what was arranged. The passenger will see these details.</p><ArrangeFields type={r.type} value={f} onChange={setF} /></>
          : <div><TextArea label="Why couldn't it be completed?" required rows={4} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /><p className="mt-1.5 text-xs text-muted">The passenger will see this, so say what happens next.</p></div>}
        <FormError>{error}</FormError>
        <ModalActions onCancel={onClose}><Button type="submit" look={ok ? "green" : "red"} size="lg" busy={busy}>{ok ? "Mark as completed" : "Mark as not completed"}</Button></ModalActions>
      </form>
    </Modal>
  );
}

function EditModal({ request: r, onClose, onDone }: Props) {
  const { busy, error, save } = useSave();
  const [f, setF] = useState<Arranged>(r.arranged ?? {});
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => onDone(await api.put<RequestDetail>(`/requests/${r.id}`, { arranged: checkArranged(r.type, f) }), "The details were updated.")); };
  return <Modal title="Edit what was arranged" onClose={onClose}><form onSubmit={submit} noValidate className="space-y-5"><ArrangeFields type={r.type} value={f} onChange={setF} /><FormError>{error}</FormError><ModalActions onCancel={onClose}><Button type="submit" look="primary" size="lg" busy={busy}>Save</Button></ModalActions></form></Modal>;
}

export function ArrangementCard({ request: r, onDone }: { request: RequestDetail; onDone: Props["onDone"] }) {
  const [editing, setEditing] = useState(false);
  const fields = (ARRANGE[r.type] ?? []).filter((x) => r.arranged?.[x.key]);
  if (!r.processing && !r.arranged && !r.failure) return null;
  return (
    <Card><CardTitle action={r.arranged && <Button size="sm" onClick={() => setEditing(true)}>Edit</Button>}>Arrangement</CardTitle>
      <div className="space-y-5 p-6">
        {r.failure && <p className="rounded-lg bg-red-50 px-4 py-3 text-[#b3261e]"><span className="font-semibold">Couldn't be completed.</span> {r.failure}</p>}
        {fields.length > 0 && <dl className="grid grid-cols-2 gap-x-6 gap-y-5">{fields.map((x) => <Info key={x.key} label={x.staffOnly ? `${x.label.replace(" (₦)", "")}, staff only` : x.label}>{showArranged(x, r.arranged![x.key])}</Info>)}</dl>}
        {r.processing && <dl className={`grid grid-cols-2 gap-x-6 gap-y-5 ${fields.length || r.failure ? "border-t border-line pt-5" : ""}`}><Info label="Arranged By">{r.processing.handler}</Info><Info label="Their Reference">{r.processing.reference || "-"}</Info><Info label="Started By">{r.processing.by}</Info><Info label="Started On">{r.processing.at}</Info>{r.processing.note && <div className="col-span-2"><Info label="Note for the Team">{r.processing.note}</Info></div>}</dl>}
      </div>
      {editing && <EditModal request={r} onClose={() => setEditing(false)} onDone={(next, m) => { setEditing(false); onDone(next, m); }} />}
    </Card>
  );
}
