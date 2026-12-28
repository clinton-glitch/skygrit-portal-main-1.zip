import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordField, { PasswordRules } from "../components/PasswordField";
import { Button, ButtonLink, FormError, Input, Loading } from "../components/ui";
import { api } from "../lib/api";
import { checkPassword } from "../lib/password";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";

const toLogin = (label: string) => <ButtonLink to="/login" look="primary" className="mt-8 h-14 w-full text-base">{label}</ButtonLink>;

export function ForgotPassword() {
  const { busy, error, save } = useSave();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <AuthShell title="Check your email" text={<>If <strong className="font-semibold text-ink">{email}</strong> has a Skygrit account, we've sent it a link to set a new password. The link works for 30 minutes.</>}>{toLogin("Back to log in")}<button type="button" onClick={() => setSent(false)} className="mt-4 min-h-11 w-full font-medium text-brand hover:underline">Use a different email</button></AuthShell>;
  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => { await api.post("/auth/forgot", { email }); setSent(true); }); };
  return (
    <AuthShell title="Reset your password" text="Enter your work email and we'll send you a link to set a new one.">
      <form onSubmit={submit} className="mt-9">
        <Input label="Email" type="email" required autoComplete="username" placeholder="name@airline.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <FormError>{error}</FormError>
        <Button type="submit" look="primary" busy={busy} disabled={!email} className="mt-8 h-14 w-full text-base">Send reset link</Button>
        <ButtonLink to="/login" className="mt-3 h-12 w-full border-transparent! text-brand!">Back to log in</ButtonLink>
      </form>
    </AuthShell>
  );
}

/* Opened from an email: an invitation for a new user, or a forgotten password. */
export function SetPassword({ invite }: { invite: boolean }) {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { data: link, error: linkError, reload } = useData<{ valid: boolean; email: string }>(`/auth/${encodeURIComponent(token) || "none"}`);
  const { busy, error, save } = useSave();
  const [f, setF] = useState({ next: "", again: "" });
  const [done, setDone] = useState(false);

  if (!link) return <AuthShell title={invite ? "Welcome to Skygrit" : "Set a new password"} text="Checking your link."><Loading error={linkError} retry={reload} /></AuthShell>;
  if (!link.valid) return invite
    ? <AuthShell title="This invitation has expired" text="Invitation links work for 48 hours and can be used once. Ask your administrator to send you a new one.">{toLogin("Go to log in")}</AuthShell>
    : <AuthShell title="This link has expired" text="Reset links work for 30 minutes and can be used once. Request a new one to continue."><ButtonLink to="/forgot-password" look="primary" className="mt-8 h-14 w-full text-base">Send a new link</ButtonLink></AuthShell>;
  if (done) return <AuthShell title={invite ? "Your account is ready" : "Your password was changed"} text="Log in with your new password to continue.">{toLogin("Log in")}</AuthShell>;

  const submit = (e: FormEvent) => { e.preventDefault(); save(async () => { checkPassword(f.next, f.again); await api.post("/auth/reset", { token, newPassword: f.next }); setDone(true); }); };
  return (
    <AuthShell title={invite ? "Welcome to Skygrit" : "Set a new password"} text={<>{invite ? "Choose a password to activate your account" : "Choose a new password for your account"}, <strong className="font-semibold text-ink">{link.email}</strong>.</>}>
      <form onSubmit={submit} className="mt-9 space-y-6">
        <div><PasswordField label="New Password" auto="new-password" value={f.next} onChange={(next) => setF({ ...f, next })} /><PasswordRules value={f.next} /></div>
        <PasswordField label="Confirm New Password" auto="new-password" value={f.again} onChange={(again) => setF({ ...f, again })} />
        <FormError>{error}</FormError>
        <Button type="submit" look="primary" busy={busy} disabled={!f.next || !f.again} className="h-14 w-full text-base">{invite ? "Activate account" : "Save new password"}</Button>
      </form>
    </AuthShell>
  );
}
