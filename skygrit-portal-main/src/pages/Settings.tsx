import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import ListsSettings from "../components/ListsSettings";
import PasswordField, { PasswordRules } from "../components/PasswordField";
import { useToast } from "../components/toast";
import { Button, Card, CardTitle, FormError, Info, Loading, PageHeader, Select, Tabs, Toggle } from "../components/ui";
import { api } from "../lib/api";
import { brand } from "../lib/brand";
import { checkPassword } from "../lib/password";
import { SETTINGS_TABS, START_PAGES, useTab } from "../lib/tabs";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import { changePassword, live } from "../lib/http";
import { staff } from "../lib/session";
import type { AirlineSettings, MySettings } from "../types";

/* Holds the edits to one settings record, and knows whether there is anything to save. */
function useDraft<T extends { id: string }>(start: T, done: string) {
  const toast = useToast();
  const { busy, error, save } = useSave();
  const [saved, setSaved] = useState(start);
  const [f, setF] = useState(start);
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => { await api.put(`/preferences/${f.id}`, f); setSaved(f); toast(done); }); };
  const actions = <><FormError>{error}</FormError><div className="mt-6 flex flex-wrap justify-end gap-3"><Button disabled={!dirty} onClick={() => setF(saved)}>Cancel</Button><Button type="submit" look="primary" busy={busy} disabled={!dirty}>Save Changes</Button></div></>;
  return { f, set: (change: Partial<T>) => setF({ ...f, ...change }), submit, actions };
}

const Row = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => <div className="flex items-center justify-between gap-6 border-b border-line/70 px-6 py-4 last:border-0"><div><p className="font-medium">{title}</p><p className="mt-0.5 text-[13px] text-muted">{text}</p></div>{children}</div>;

const EMAILS = [["approvals", "Requests waiting for approval", "When a passenger request needs a decision"], ["policies", "Policy changes", "When someone creates, edits or deactivates a policy"], ["weekly", "Weekly summary", "Requests, refunds and response times from the past week"]] as const;

function Preferences({ start }: { start: MySettings }) {
  const { f, set, submit, actions } = useDraft(start, "Your preferences were saved.");
  return (
    <form onSubmit={submit}>
      <Card><CardTitle>My Account</CardTitle><dl className="grid gap-5 p-6 sm:grid-cols-3"><Info label="Full Name">{staff().name}</Info><Info label="Role">{staff().role}</Info><Info label="Airline">{staff().airline || brand.name}</Info></dl><p className="border-t border-line/70 px-6 py-3.5 text-[13px] text-muted">To change your name or role, ask an administrator to update you in User Management.</p></Card>
      <Card className="mt-5"><CardTitle>Display</CardTitle><div className="grid gap-5 p-6 sm:grid-cols-2">
        <Select label="Start Page" hint="The page you see after you log in" options={Object.keys(START_PAGES)} value={f.start} onChange={(e) => set({ start: e.target.value })} />
        <Select label="Side Menu" hint="Applies the next time you log in" options={["Icons and names", "Icons only"]} value={f.menu} onChange={(e) => set({ menu: e.target.value })} />
      </div></Card>
      <Card className="mt-5"><CardTitle>Email Me About</CardTitle>{EMAILS.map(([k, title, text]) => <Row key={k} title={title} text={text}><Toggle label={title} on={f[k]} onChange={(v) => set({ [k]: v })} /></Row>)}</Card>
      {actions}
    </form>
  );
}

function Password() {
  const toast = useToast();
  const { busy, error, save } = useSave();
  const [f, setF] = useState({ now: "", next: "", again: "" });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(async () => {
      if (f.next === f.now) throw new Error("Your new password must be different from the current one.");
      checkPassword(f.next, f.again);
      if (!live()) throw new Error("You're using sample data. Log in with your staff account to change your password.");
      await changePassword(f.now, f.next);
      setF({ now: "", next: "", again: "" });
      toast("Your password was changed.");
    });
  };
  return (
    <Card className="max-w-2xl"><CardTitle>Change Password</CardTitle>
      <form onSubmit={submit} className="space-y-5 p-6">
        <PasswordField label="Current Password" auto="current-password" value={f.now} onChange={(now) => setF({ ...f, now })} />
        <div><PasswordField label="New Password" auto="new-password" value={f.next} onChange={(next) => setF({ ...f, next })} />
          <PasswordRules value={f.next} /></div>
        <PasswordField label="Confirm New Password" auto="new-password" value={f.again} onChange={(again) => setF({ ...f, again })} />
        <FormError>{error}</FormError>
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1"><p className="text-[13px] text-muted">Forgot your current password? Log out and choose Forgot password.</p><Button type="submit" look="primary" busy={busy} disabled={!f.now || !f.next || !f.again}>Change Password</Button></div>
      </form>
    </Card>
  );
}

function General({ start }: { start: AirlineSettings }) {
  const { f, set, submit, actions } = useDraft(start, "General settings saved.");
  return (
    <form onSubmit={submit}>
      <Card><CardTitle>Region and Format</CardTitle><div className="grid gap-5 p-6 sm:grid-cols-2">
        <Select label="Time Zone" options={["Kigali (GMT+2)", "Lagos (GMT+1)", "London (GMT)", "Dubai (GMT+4)"]} value={f.zone} onChange={(e) => set({ zone: e.target.value })} />
        <Select label="Date Format" options={["27 Dec 2026", "27/12/2026", "12/27/2026", "2026-12-27"]} value={f.dates} onChange={(e) => set({ dates: e.target.value })} />
        <Select label="Currency" options={["Nigerian naira (₦)", "Rwandan franc (RF)", "US dollar ($)", "Euro (€)", "British pound (£)"]} value={f.currency} onChange={(e) => set({ currency: e.target.value })} />
      </div></Card>
      <Card className="mt-5"><CardTitle>Security</CardTitle><div className="grid gap-5 p-6 sm:grid-cols-2"><Select label="Sign Out Automatically" hint="After this long with no activity" options={["15 minutes", "30 minutes", "1 hour", "4 hours"]} value={f.signOut} onChange={(e) => set({ signOut: e.target.value })} /></div></Card>
      <p className="mt-4 text-[13px] text-muted">These settings apply to everyone at {brand.name}.</p>
      {actions}
    </form>
  );
}

export default function Settings() {
  const [tab, setTab] = useTab(SETTINGS_TABS, "/settings");
  const mine = useData<MySettings>("/preferences/me");
  const airline = useData<AirlineSettings>("/preferences/airline");
  /* Opening a tab loads the latest saved values. */
  const open = (t: string) => { setTab(t); void mine.reload(); void airline.reload(); };
  return (
    <>
      <PageHeader title="Settings" sub="Manage your preferences, password, general settings and lists" />
      <Tabs items={SETTINGS_TABS} value={tab} onChange={open} />
      <div className="mt-6 max-w-5xl">
        {tab === "Password" ? <Password /> : tab === "Lists" ? <ListsSettings />
          : tab === "Preferences" ? (mine.data ? <Preferences start={mine.data} /> : <Loading error={mine.error} retry={mine.reload} />)
          : airline.data ? <General start={airline.data} /> : <Loading error={airline.error} retry={airline.reload} />}
      </div>
    </>
  );
}
