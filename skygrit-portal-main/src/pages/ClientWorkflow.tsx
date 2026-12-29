import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useToast } from "../components/toast";
import { BackLink, Button, Card, FormError, Loading, PageHeader } from "../components/ui";
import { api } from "../lib/api";
import { RESOLUTIONS } from "../lib/clientRules";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { Client } from "../types";

const box = (on: boolean, extra = "") => `rounded-lg border px-5 transition-colors ${on ? "border-brand bg-brand-soft" : "border-line bg-white hover:bg-field"} ${extra}`;
const Pick = ({ type, name, on, disabled, onChange, title, children }: { type: "checkbox" | "radio"; name: string; on: boolean; disabled?: boolean; onChange: () => void; title: string; children?: ReactNode }) => (
  <label className={box(on, "flex items-start gap-3 py-4")}><input type={type} name={name} checked={on} disabled={disabled} onChange={onChange} className="mt-0.5 size-[18px] shrink-0 accent-brand" /><span><span className="font-medium">{title}</span>{children && <span className="mt-1.5 block text-[13px] leading-5 text-ink-2">{children}</span>}</span></label>
);
const START = "Eligibility Checks → Refund Calculation → Passenger Acceptance → Passenger Authentication/Validation (OTP) → In Progress (Queued based on refund timeline)";

function Editor({ client }: { client: Client }) {
  const toast = useToast();
  const { busy, error, save } = useSave();
  const [w, setW] = useState(client.workflow);
  const hours = w.cancel.until === "hours";
  const saveAll = async () => {
    if (hours && !(Number.isInteger(w.cancel.hours) && w.cancel.hours >= 1 && w.cancel.hours <= 720)) throw new Error("Please enter how many hours passengers have to cancel, from 1 to 720.");
    await api.put(`/clients/${client.id}`, { workflow: w }); toast("Configuration saved.");
  };
  const flip = (o: string) => setW({ ...w, options: w.options.includes(o) ? w.options.filter((x) => x !== o) : [...w.options, o] });
  return (
    <>
      <PageHeader title={`Workflow Configuration: ${client.name}`} sub={client.id === "default" ? "Used when a passenger isn't linked to a client" : "Define resolution options and workflows for this client"}><BackLink to={client.id === "default" ? "/clients" : `/clients/${client.id}`} /></PageHeader>
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-lg font-semibold">Resolution Options</h2><p className="mt-1 text-[13px] text-muted">Select the resolution options available for this client type</p><p className="mt-1 text-[13px] text-muted">Passengers see changes within a minute. Refund and Compensation also need an active policy that pays. <Link to="/policies" className="font-medium text-brand hover:underline">Go to Policies</Link></p></div><Button look="primary" size="lg" busy={busy} onClick={() => save(saveAll)}>Save Configuration</Button></div>
        <FormError>{error}</FormError>
        <div className="mt-5 grid gap-4 border-b border-line pb-8 sm:grid-cols-3 xl:grid-cols-5">{RESOLUTIONS.map((o) => <Pick key={o} type="checkbox" name="options" title={o} on={w.options.includes(o)} onChange={() => flip(o)}>{client.limits?.[o]?.text}</Pick>)}</div>
        {!w.options.includes("Refund") ? <p className="mt-8 rounded-lg bg-field px-5 py-4 text-ink-2">Refund is off for this client, so there is no refund workflow to set up. Tick Refund above to configure it.</p> : <>
        <fieldset className="mt-8"><legend className="text-lg font-semibold">Refund Workflow</legend><p className="mt-1 text-[13px] text-muted">Configure the refund workflow process for this client</p>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="relative [&>label]:h-full"><Pick type="radio" name="mode" title="Semi-Automated Flow" on={w.mode === "semi"} onChange={() => setW({ ...w, mode: "semi" })}>{START} → <strong className="font-semibold">Airline Internal Approval(s)</strong> → Payment Processing → Approved</Pick>{w.mode === "semi" && <Link to="/clients/approvals" state={{ back: `/clients/${client.id}/workflow` }} className="absolute top-3 right-3 rounded-md border border-brand/40 bg-white px-2.5 py-1 text-xs font-medium text-brand hover:bg-brand-soft">Configure Approvals</Link>}</div>
            <div className="[&>label]:h-full"><Pick type="radio" name="mode" title="Fully Automated Flow" on={w.mode === "full"} onChange={() => setW({ ...w, mode: "full" })}>{START} → Payment Processing → Approved</Pick></div>
          </div>
        </fieldset>
        <h3 className="mt-7 mb-4 text-base font-semibold">Refund Display - Value and Breakdown</h3>
        <div className="grid gap-4 lg:grid-cols-2"><Pick type="checkbox" name="show" title="Involuntary Cancellation" on={w.involuntary} onChange={() => setW({ ...w, involuntary: !w.involuntary })}>Airline-Initiated (e.g., flight cancellations, schedule changes)</Pick><Pick type="checkbox" name="show" title="Voluntary Cancellation" on={w.voluntary} disabled onChange={() => setW({ ...w, voluntary: !w.voluntary })}>Can't be changed yet</Pick></div>
        <fieldset className="mt-7"><legend className="text-base font-semibold">Refund Retry Method</legend><p className="mt-1 mb-4 text-[13px] text-muted">Retry payment request beyond the airline's configured refund timeline</p>
          <div className="grid gap-4 sm:grid-cols-3">{([["manual", "Manual Retry", "By airline staff"], ["automated", "Automated Retry", "System-triggered"], ["both", "Both Methods", "Manual + Automated"]] as const).map(([v, t, d]) => <label key={v} className={box(w.retry === v, "py-4 text-center has-focus-visible:outline-2 has-focus-visible:outline-brand")}><input type="radio" name="retry" className="sr-only" checked={w.retry === v} onChange={() => setW({ ...w, retry: v })} /><span className="font-medium">{t}</span><span className="mt-1 block text-xs text-ink-2">{d}</span></label>)}</div>
        </fieldset>
        </>}
        {(w.options.includes("Refund") || w.options.includes("Compensation")) && <fieldset className="mt-7"><legend className="text-base font-semibold">Payment to the Passenger</legend><p className="mt-1 mb-4 text-[13px] text-muted">What pays an approved refund or cash compensation into the passenger's bank account. Requests already submitted keep the setting they were submitted with.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <Pick type="radio" name="pay" title="Automatic" on={w.pay === "automatic"} onChange={() => setW({ ...w, pay: "automatic" })}>{w.mode === "full" ? "Paid as soon as the passenger submits the request. Nobody checks it first." : "Paid as soon as the last approval is given. Nobody needs to click Pay."}</Pick>
            <Pick type="radio" name="pay" title="Manual" on={w.pay === "manual"} onChange={() => setW({ ...w, pay: "manual" })}>Waits after approval until staff open the request and click Pay.</Pick>
          </div>
        </fieldset>}
        <fieldset className="mt-7"><legend className="text-base font-semibold">Passenger Cancellation</legend><p className="mt-1 mb-4 text-[13px] text-muted">When passengers can cancel their own request. They can never cancel once it has been sent out for payment or to be arranged. Requests already submitted keep the setting they were submitted with.</p>
          <div className="grid gap-4 lg:grid-cols-3">
            <Pick type="radio" name="cancel" title="Until it is sent out" on={w.cancel.until === "sent"} onChange={() => setW({ ...w, cancel: { ...w.cancel, until: "sent" } })}>Based on status. Passengers can cancel at any time before payment or arrangements start, even after approval.</Pick>
            <Pick type="radio" name="cancel" title="For a number of hours" on={hours} onChange={() => setW({ ...w, cancel: { ...w.cancel, until: "hours" } })}>Passengers can cancel for this long after submitting, if it hasn't been sent out yet.</Pick>
            <Pick type="radio" name="cancel" title="Not allowed" on={w.cancel.until === "never"} onChange={() => setW({ ...w, cancel: { ...w.cancel, until: "never" } })}>Passengers don't see a cancel button. They can still send a message.</Pick>
          </div>
          {hours && <label className="mt-4 flex items-center gap-3"><span className="font-medium">Hours to cancel</span><input type="number" min={1} max={720} step={1} value={w.cancel.hours || ""} onChange={(e) => setW({ ...w, cancel: { ...w.cancel, hours: Number(e.target.value) } })} className="h-11 w-28 rounded-lg border border-line bg-white px-3" /></label>}
          {w.cancel.until !== "never" && w.mode === "full" && w.pay === "automatic" && <p className="mt-4 rounded-lg bg-field px-5 py-4 text-[13px] text-ink-2">With the Fully Automated Flow and Automatic payment, bank refunds are sent out as soon as they are submitted, so passengers have no time to cancel those.</p>}
        </fieldset>
      </Card>
    </>
  );
}

export default function ClientWorkflow() {
  const { id = "" } = useParams();
  const { data, error, reload } = useData<Client>(`/clients/${id}`);
  return data ? <Editor key={id} client={data} /> : <Loading error={error} retry={reload} />;
}
