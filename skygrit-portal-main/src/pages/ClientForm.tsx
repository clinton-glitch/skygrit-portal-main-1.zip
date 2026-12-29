import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useToast } from "../components/toast";
import { BackLink, Button, ButtonLink, Card, FormError, Input, Loading, PageHeader, Select } from "../components/ui";
import { api } from "../lib/api";
import { isGeneral, startingOptions } from "../lib/clientRules";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { Client, Unit } from "../types";

const MANAGEMENT = ["Specific", "General"];
const FARES = ["Regular", "Discounted/Promotional"];

function Form({ client, clients, units }: { client?: Client; clients: Client[]; units: Unit[] }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { busy, error, save } = useSave();
  const known = (v?: string) => (!v || v === "-" ? "" : v);
  const [f, setF] = useState({ management: client?.management ?? "", name: client?.management === "General" ? "" : client?.name ?? "", account: known(client?.account), email: known(client?.email), type: client?.type ?? "", unit: client?.unit ?? "", category: client?.category ?? "", fares: known(client?.fares) });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const back = client ? `/clients/${client.id}` : "/clients";

  /* Which fields show depends on the answers above them. Indirect sales clients are always corporate. */
  const category = f.type === "Indirect Sales" ? "Corporate" : f.type ? f.category : "";
  const corporate = category === "Corporate", individual = category === "Non-Corporate";
  const general = f.management === "General", name = f.name.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(async () => {
      const others = clients.filter((c) => c.id !== client?.id), fares = individual ? f.fares : "-";
      if (general) {
        const same = others.find((c) => c.management === "General" && c.unit === f.unit && c.type === f.type && c.category === category && (!individual || c.fares === fares));
        if (same) throw new Error(`${same.name} already covers this kind of client.`);
      } else {
        if (isGeneral(name)) throw new Error("A Specific client's name can't start with General_. Choose General as the management type instead.");
        if (others.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw new Error(`${name} is already in the client list.`);
      }
      const body = { management: f.management, name: general ? "" : name, type: f.type, unit: f.unit, category, account: (corporate && f.account.trim()) || "-", fares, email: f.email };
      const saved = client ? await api.put<Client>(`/clients/${client.id}`, body)
        : await api.post<Client>("/clients", { ...body, workflow: { options: startingOptions(f.type, category), mode: "semi", involuntary: true, voluntary: true, retry: "manual", pay: "automatic", cancel: { until: "hours", hours: 48 } } });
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
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            <Select className={soft} label="Management Type" placeholder="Select Management Type" options={MANAGEMENT} value={f.management} onChange={set("management")} required hint={general ? "Covers every client of one kind. Its name is created for you." : f.management ? "Covers one named client only." : "Specific is for one named client. General is for every client of one kind."} />
            {f.management && <>
            {!general && <Input className={soft} label="Client Name" placeholder="Enter official agency / client name" value={f.name} onChange={set("name")} required />}
            <Input className={soft} label="Primary Email Address" type="email" placeholder="michelle@example.com" value={f.email} onChange={set("email")} required />
            <Select className={soft} label="Business Unit" placeholder="Select Unit (e.g. Commercial)" options={units.filter((u) => u.status === "Active" || u.name === f.unit).map((u) => u.name)} value={f.unit} onChange={set("unit")} required />
            <Select className={soft} label="Type" placeholder="Select Sales Type (e.g. Indirect Sales)" options={["Direct Sales", "Indirect Sales"]} value={f.type} onChange={set("type")} required />
            {f.type && <Select className={soft} label="Category" placeholder="Select Category (e.g. Corporate)" options={f.type === "Indirect Sales" ? ["Corporate"] : ["Corporate", "Non-Corporate"]} value={category} onChange={set("category")} required hint={f.type === "Indirect Sales" ? "Indirect sales clients are always corporate." : undefined} />}
            {corporate && <Input className={soft} label="Internal Account" placeholder="e.g., WKN12345" value={f.account} onChange={set("account")} required />}
            {individual && <Select className={soft} label="Fares" placeholder="Select fares" options={!f.fares || FARES.includes(f.fares) ? FARES : [f.fares, ...FARES]} value={f.fares} onChange={set("fares")} required />}
            </>}
          </div>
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
