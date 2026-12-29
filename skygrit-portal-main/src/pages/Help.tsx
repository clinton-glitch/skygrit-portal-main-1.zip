import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Mail, MapPin, MessageCircle, Phone, Plus } from "lucide-react";
import Icon from "../components/Icon";
import { useToast } from "../components/toast";
import { Button, Card, CardTitle, Chip, FormError, Info, Input, Loading, Modal, ModalActions, PageHeader, SearchBox, Select, StatusDot, Table, Tabs, TextArea } from "../components/ui";
import { CONTACT, FAQS, FIXES, TOPICS } from "../data/manual";
import { api } from "../lib/api";
import { HELP_TABS, useTab } from "../lib/tabs";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { SupportContact } from "../lib/serverSettings";
import type { SupportRequest } from "../types";

const EMPTY = { subject: "", module: "", priority: "Normal", details: "" };

function NewRequest({ to, onClose, onSent }: { to: string; onClose: () => void; onSent: (r: SupportRequest) => void }) {
  const { busy, error, save } = useSave();
  const [f, setF] = useState(EMPTY);
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => { const r = await api.post<SupportRequest>("/support", f); window.location.href = `mailto:${to}?subject=${encodeURIComponent(`[${f.priority}] ${f.module}: ${f.subject}`)}&body=${encodeURIComponent(f.details)}`; onSent(r); }); };
  return (
    <Modal title="New Support Request" sub="This opens your email app with the details filled in" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Input label="Subject" placeholder="e.g. Report won't download" required value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label="Module" placeholder="Select module" required options={TOPICS.map((t) => t.name)} value={f.module} onChange={(e) => setF({ ...f, module: e.target.value })} />
          <Select label="Priority" options={["Low", "Normal", "High"]} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} />
        </div>
        <TextArea label="What happened?" placeholder="Include what you were doing and what you expected to see" required value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} />
        <FormError>{error}</FormError>
        <ModalActions onCancel={onClose}><Button type="submit" look="primary" size="lg" busy={busy}>Write Email</Button></ModalActions>
      </form>
    </Modal>
  );
}

function Faqs({ onAsk }: { onAsk: () => void }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(FAQS[0].items[0][0]);
  const q = search.trim().toLowerCase();
  const groups = FAQS.map((g) => ({ ...g, items: g.items.filter((i) => !q || i.join(" ").toLowerCase().includes(q)) })).filter((g) => g.items.length);
  return (
    <>
      <SearchBox placeholder="Search the FAQs" value={search} onChange={setSearch} className="sm:w-96" />
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.group}>
            <CardTitle>{g.group}</CardTitle>
            {g.items.map(([question, answer]) => {
              const on = open === question;
              return (
                <div key={question} className="border-b border-line/70 last:border-0">
                  <h3><button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : question)} className="flex w-full items-center justify-between gap-4 px-6 py-3.5 text-left font-medium hover:text-brand">{question}<ChevronDown className={`size-4 shrink-0 text-ink-2 transition-transform ${on ? "rotate-180" : ""}`} aria-hidden /></button></h3>
                  {on && <p className="max-w-[75ch] px-6 pb-4 leading-6 text-ink-2">{answer}</p>}
                </div>
              );
            })}
          </Card>
        ))}
      </div>
      {!groups.length && <div className="rounded-xl border border-dashed border-[#d9dde1] px-6 py-16 text-center"><p className="font-medium">No answers match "{search.trim()}".</p><p className="mt-1 mb-5 text-muted">Try another word, or ask the Skygrit team.</p><Button look="blue" onClick={onAsk}>New Support Request</Button></div>}
    </>
  );
}

function SelfService() {
  return (
    <>
      <h2 className="text-lg font-semibold">Fix a common problem</h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
        {FIXES.map((f) => (
          <Card key={f.title} className="flex flex-col p-6">
            <h3 className="text-base font-semibold">{f.title}</h3>
            <ol className="mt-3 mb-5 list-decimal space-y-2 pl-5 leading-6 text-ink-2 marker:text-muted">{f.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <Link to={f.to} className="mt-auto inline-flex items-center gap-1.5 self-start font-medium text-brand hover:underline">{f.link}<ArrowRight className="size-4" aria-hidden /></Link>
          </Card>
        ))}
      </div>
      <div className="mt-9 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Step-by-step guides</h2><Link to="/manual" className="font-medium text-brand hover:underline">Open the User Manual</Link></div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {TOPICS.slice(0, 8).map((t) => (
          <li key={t.id}><Link to={`/manual/${t.id}`} className="flex h-full items-center gap-3.5 rounded-xl border border-line bg-white p-4 shadow-card transition-colors hover:border-brand/40 hover:bg-brand-soft"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon name={t.icon} size={20} /></span><span><span className="block font-semibold">{t.name}</span><span className="text-[13px] text-muted">{t.guides.length} {t.guides.length === 1 ? "guide" : "guides"}</span></span></Link></li>
        ))}
      </ul>
    </>
  );
}

function ContactCard({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children: ReactNode }) {
  return <Card className="flex flex-col items-start p-6"><span aria-hidden className="grid size-11 place-items-center rounded-lg bg-brand-soft text-brand [&>svg]:size-5">{icon}</span><h2 className="mt-4 text-base font-semibold">{title}</h2><p className="mt-1 mb-4 text-muted">{text}</p><div className="mt-auto max-w-full font-medium break-words">{children}</div></Card>;
}
const link = "text-brand hover:underline";

/* The airline's own support details come first. Skygrit's are used for any it hasn't saved. */
function Contact({ onAsk, airline }: { onAsk: () => void; airline?: SupportContact }) {
  const email = airline?.email || CONTACT.email, phone = airline?.phone || CONTACT.phone, digits = (t: string) => t.replace(/[^\d+]/g, "");
  const chat = airline?.whatsapp ? `https://wa.me/${digits(airline.whatsapp).replace("+", "")}` : CONTACT.whatsapp;
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-4">
        <ContactCard icon={<Mail />} title="Email" text="Best for questions with details or files."><a href={`mailto:${email}`} className={link}>{email}</a></ContactCard>
        <ContactCard icon={<Phone />} title="Phone" text="Best for something urgent."><a href={`tel:${digits(phone)}`} className={link}>{phone}</a></ContactCard>
        <ContactCard icon={<MessageCircle />} title="WhatsApp" text="Best for a quick question."><a href={chat} target="_blank" rel="noreferrer" className={link}>Start a chat</a></ContactCard>
        <ContactCard icon={<MapPin />} title="Office" text="June Infrastructure Technology">{CONTACT.address}</ContactCard>
      </div>
      <Card className="mt-5 flex flex-wrap items-center justify-between gap-5 p-6"><div><h2 className="text-base font-semibold">Need more help?</h2><p className="mt-1 text-ink-2">Send us a support request by email.</p></div><Button look="primary" onClick={onAsk}>New Support Request</Button></Card>
    </>
  );
}

function MyRequests({ rows }: { rows: SupportRequest[] }) {
  const [view, setView] = useState<SupportRequest | null>(null);
  return (
    <>
      <Card>
        <Table rows={rows} rowKey={(r) => r.id} empty="Requests you write while this page is open show here. Replies come by email." columns={[
          { head: "Request ID", cell: (r) => r.id }, { head: "Subject", cell: (r) => <span title={r.subject} className="block max-w-80 truncate font-medium">{r.subject}</span> }, { head: "Module", cell: (r) => r.module }, { head: "Priority", cell: (r) => <Chip>{r.priority}</Chip> }, { head: "Status", cell: (r) => <StatusDot status={r.status} /> }, { head: "Sent On", cell: (r) => r.updated },
          { head: <span className="sr-only">Actions</span>, className: "text-right", cell: (r) => <button type="button" aria-label={`View ${r.id}`} onClick={() => setView(r)} className="rounded font-medium text-brand hover:underline">View</button> }]} />
      </Card>
      {view && <Modal title={view.subject} sub={`${view.id}, sent on ${view.updated}`} onClose={() => setView(null)}><dl className="grid grid-cols-3 gap-5"><Info label="Module">{view.module}</Info><Info label="Priority">{view.priority}</Info><Info label="Status"><StatusDot status={view.status} /></Info></dl><h3 className="mt-6 text-xs text-muted">What happened</h3><p className="mt-1 leading-6 break-words whitespace-pre-line">{view.details}</p>{view.reply && <div className="mt-5 rounded-lg bg-brand-soft px-4 py-3"><h3 className="font-semibold">Reply from Skygrit</h3><p className="mt-1 leading-6">{view.reply}</p></div>}</Modal>}
    </>
  );
}

export default function Help() {
  const toast = useToast();
  const [tab, setTab] = useTab(HELP_TABS, "/help");
  const { data, error, reload } = useData<SupportRequest[]>("/support");
  const [asking, setAsking] = useState(false);
  const { data: airline } = useData<SupportContact>("/contact", asking || tab === "Contact Us");
  const email = airline?.email || CONTACT.email;
  const ask = () => setAsking(true);
  const sent = (r: SupportRequest) => { setAsking(false); toast(`${r.subject} is ready in your email app.`); setTab("My Requests"); return reload(); };
  return (
    <>
      <PageHeader title="Help & Support" sub="Find an answer, fix a common problem or contact the Skygrit team"><Button look="primary" onClick={ask}><Plus className="size-4" aria-hidden />New Support Request</Button></PageHeader>
      <Tabs items={HELP_TABS} value={tab} onChange={setTab} />
      <div className="mt-6">
        {tab === "FAQs" && <Faqs onAsk={ask} />}
        {tab === "Self-Service" && <SelfService />}
        {tab === "Contact Us" && <Contact onAsk={ask} airline={airline} />}
        {tab === "My Requests" && (data ? <MyRequests rows={data} /> : <Loading error={error} retry={reload} />)}
      </div>
      {asking && <NewRequest to={email} onClose={() => setAsking(false)} onSent={sent} />}
    </>
  );
}
