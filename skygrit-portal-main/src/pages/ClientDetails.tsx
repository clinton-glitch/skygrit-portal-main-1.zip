import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, EyeOff, X } from "lucide-react";
import { BackLink, ButtonLink, Card, Chip, Loading, PageHeader } from "../components/ui";
import { RESOLUTIONS } from "../lib/clientRules";
import { useData } from "../lib/useData";
import type { Client } from "../types";
import type { ReactNode } from "react";

const Item = ({ label, children }: { label: string; children: ReactNode }) => <div><dt className="text-[13px] font-medium tracking-wide text-muted uppercase">{label}</dt><dd className="mt-2 text-base font-medium break-words">{children}</dd></div>;

export default function ClientDetails() {
  const { id = "" } = useParams();
  const { data: c, error, reload } = useData<Client>(`/clients/${id}`);
  if (!c) return <Loading error={error} retry={reload} />;
  return (
    <>
      <PageHeader title={`Client Details: ${c.name}`} badge={<Chip>{c.status}</Chip>} sub="Verify configuration status, business channels, and automatic resolution policies"><BackLink to="/clients" /></PageHeader>
      <Card className="p-6 sm:px-10 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5"><h2 className="text-lg font-semibold">General Account Information</h2><div className="flex flex-wrap gap-3"><ButtonLink to={`/clients/${id}/edit`}>Edit Client Profile</ButtonLink><ButtonLink to={`/clients/${id}/workflow`} look="primary">Client Configuration<ArrowRight className="size-4" aria-hidden /></ButtonLink></div></div>
        <dl className="grid gap-x-8 gap-y-8 py-7 sm:grid-cols-2 lg:grid-cols-3"><Item label="Client Name">{c.name}</Item><Item label="Client ID"><span className="text-brand">{c.id}</span></Item><Item label="Internal Account Code">{c.account || "-"}</Item><Item label="Primary Contact Email">{c.email}</Item><Item label="Business Channel Type"><Chip>{c.type}</Chip></Item><Item label="Fares Allowed">{c.fares === "-" ? "Regular and Public Published" : c.fares}</Item></dl>
        <h2 className="border-b border-line pb-5 text-lg font-semibold">Organizational Properties</h2>
        <dl className="grid gap-x-8 gap-y-8 pt-7 sm:grid-cols-2 lg:grid-cols-3"><Item label="Business Unit Assignment">{c.unit}</Item><Item label="Client Category"><Chip>{c.category}</Chip></Item><Item label="Last Updated">{c.updated}</Item><Item label="Management Type"><Chip>{c.management}</Chip></Item><Item label="Applies To">{c.management === "General" ? "Every client of this kind" : "This client only"}</Item></dl>
        <h2 className="mt-9 border-b border-line pb-5 text-lg font-semibold">Resolution Options</h2>
        <ul className="grid gap-3 pt-6 sm:grid-cols-2 xl:grid-cols-3">
          {RESOLUTIONS.map((o) => {
            const on = c.workflow.options.includes(o), limit = on ? c.limits?.[o] : undefined;
            const [Icon, look] = !on ? [X, "border-line bg-field text-muted"] : limit?.hidden ? [EyeOff, "border-[#f1dc8a] bg-[#fff8c9] text-[#7a4a00]"] : [Check, "border-[#bfe8cd] bg-[#f0fbf4] text-[#0f7a37]"];
            return (
              <li key={o} className={`flex items-start gap-2 rounded-lg border px-4 py-2.5 ${look}`}>
                <Icon className="mt-1 size-4 shrink-0" aria-hidden />
                <div><p className="font-medium">{o}<span className="sr-only">{on ? " on" : " off"}</span></p>{limit && <p className="mt-0.5 text-[13px]">{limit.text}</p>}</div>
              </li>
            );
          })}
        </ul>
        {RESOLUTIONS.some((o) => c.workflow.options.includes(o) && c.limits?.[o]?.hidden) && <p className="mt-4 text-[13px] text-ink-2">To show a hidden option, set its amounts in a policy and activate it. <Link to="/policies" className="font-medium text-brand hover:underline">Go to Policies</Link></p>}
      </Card>
    </>
  );
}
