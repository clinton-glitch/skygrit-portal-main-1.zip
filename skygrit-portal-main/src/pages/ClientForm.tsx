import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useToast } from "../components/toast";
import { BackLink, Button, ButtonLink, Card, FormError, Input, Loading, PageHeader, Select } from "../components/ui";
import { api } from "../lib/api";
import { generalName, isGeneral, startingOptions } from "../lib/clientRules";
import { live } from "../lib/http";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { Client, Unit } from "../types";

const FARES = ["Regular", "Discounted/Promotional"];

function Form({ client, clients, units }: { client?: Client; clients: Client[]; units: Unit[] }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { busy, error, save } = useSave();
  const known = (v?: string) => (!v || v === "-" ? "" : v);
  const [general, setGeneral] = useState(!!client && isGeneral(client.name));
  const [f, setF] = useState({ name: client?.name ?? "", account: known(client?.account), email: known(client?.email), type: client?.type ?? "", unit: client?.unit ?? "", category: client?.category ?? "", fares: known(client?.fares) });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const back = client ? `/clients/${client.id}` : "/clients";

  /* Which fields show depends on the answers above them. Indirect sales clients are always corporate. */
  const category = f.type === "Indirect Sales" ? "Corporate" : f.type ? f.category : "";
  const corporate = category === "Corporate", individual = category === "Non-Corporate";
  const ready = !!f.unit && (corporate || (individual && !!f.fares));
  const name = general ? (ready ? generalName({ ...f, category }) : "") : f.name.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(async () => {
      if (clients.some((c) => c.id !== client?.id && c.name.toLowerCase() === name.toLowerCase())) throw new Error(`${name} is already in the client list.`);
      const body = { name, type: f.type, unit: f.unit, category, account: (corporate && f.account.trim()) || "-", fares: individual ? f.fares : "-", email: general && individual && !live() ? "-" : f.email };
      const saved = client ? await api.put<Client>(`/clients/${client.id}`, body)
        : await api.post<Client>("/clients", { ...body, workflow: { options: startingOptions(f.type, category), mode: "semi", involuntary: true, voluntary: true, retry: "manual" } });
      toast(client ? "Your changes were saved." : `${saved.name} was added.`);
      navigate(`/clients/${saved.id}`);
    });
  };
  const soft = "bg-field! border-transparent! focus:border-brand!";
  return (
    <>
      <PageHeader title={client ? "Edit Client" : "Create New Client"} sub={client ? "Update client profile, business category, and fares classification" : "Add a new client to the system"}><BackLink to={back} /></PageHeader>
      <Card className="p-6 sm:p-10">
        <form onSubmit={submit}>
          {!client && <fieldset className="mb-8"><legend className="mb-3 font-medium">Who is this client?</legend>
            <div className="grid gap-4 md:grid-cols-2">{([[false, "Specific", "One named client, such as NNPC or Wakanow"], [true, "General", "Everyone of one kind, such as all direct sales corporate clients"]] as const).map(([value, title, text]) => (
              <label key={title} className={`flex items-start gap-3 rounded-lg border px-5 py-4 transition-colors ${general === value ? "border-brand bg-brand-soft" : "border-line bg-white hover:bg-field"}`}><input type="radio" name="kind" checked={general === value} onChange={() => setGeneral(value)} className="mt-0.5 size-[18px] shrink-0 accent-brand" /><span><span className="font-medium">{title}</span><span className="mt-1 block text-[13px] text-ink-2">{text}</span></span></label>))}</div>
          </fieldset>}
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            {!general && <><Input className={soft} label="Client Name" placeholder="Enter official agency / client name" value={f.name} onChange={set("name")} required />
            <Input className={soft} label="Primary Email Address" type="email" placeholder="michelle@example.com" value={f.email} onChange={set("email")} required /></>}
            <Select className={soft} label="Business Unit" placeholder="Select Unit (e.g. Commercial)" options={units.filter((u) => u.status === "Active" || u.name === f.unit).map((u) => u.name)} value={f.unit} onChange={set("unit")} required />
            <Select className={soft} label="Type" placeholder="Select Sales Type (e.g. Indirect Sales)" options={["Direct Sales", "Indirect Sales"]} value={f.type} onChange={set("type")} required />
            {f.type && <Select className={soft} label="Category" placeholder="Select Category (e.g. Corporate)" options={f.type === "Indirect Sales" ? ["Corporate"] : ["Corporate", "Non-Corporate"]} value={category} onChange={set("category")} required hint={f.type === "Indirect Sales" ? "Indirect sales clients are always corporate." : undefined} />}
            {general && (corporate || (individual && live())) && <Input className={soft} label="Primary Email Address" type="email" placeholder="michelle@example.com" value={f.email} onChange={set("email")} required />}
            {corporate && <Input className={soft} label="Internal Account" placeholder="e.g., WKN12345" value={f.account} onChange={set("account")} required />}
            {individual && <Select className={soft} label="Fares" placeholder="Select fares" options={!f.fares || FARES.includes(f.fares) ? FARES : [f.fares, ...FARES]} value={f.fares} onChange={set("fares")} required />}
          </div>
          {general && <div className="mt-8 rounded-lg bg-brand-soft px-5 py-4" aria-live="polite"><p className="text-[13px] text-ink-2">Client name (created for you)</p><p className="mt-1 font-semibold break-words">{name || <span className="font-normal text-muted">Fill in the fields above to see the name</span>}</p>{name && <p className="mt-1.5 text-[13px] text-ink-2">Use this client to create one policy for everyone of this kind.</p>}</div>}
          <FormError>{error}</FormError>
          <div className="mt-8 flex gap-4 border-t border-line pt-8"><ButtonLink to={back} size="lg">Cancel</ButtonLink><Button type="submit" look="primary" size="lg" busy={busy}>{client ? "Save Changes" : "Create Client"}</Button></div>
        </form>
      </Card>
    </>
  );
}

export default function ClientForm() {
  const { id } = useParams();
  const units = useData<Unit[]>("/units");
  const clients = useData<Client[]>("/clients");
  if (!units.data || !clients.data) return <Loading error={units.error || clients.error} />;
  const client = clients.data.find((c) => c.id === id);
  if (id && !client) return <Loading error="We couldn't find that client." />;
  return <Form key={id ?? "new"} client={client} clients={clients.data} units={units.data} />;
}
