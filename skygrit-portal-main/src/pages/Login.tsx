import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "../components/AuthShell";
import { Button, FormError, Input, Labeled } from "../components/ui";
import { dropTokens, serverLogin, wake } from "../lib/http";
import type { ApiError } from "../lib/http";
import { signIn, signedIn } from "../lib/session";
import { START_PAGES } from "../lib/tabs";
import { portalData } from "../mockData/portalData";
import type { MySettings } from "../types";

export default function Login() {
  const navigate = useNavigate();
  const { from, ended } = (useLocation().state ?? {}) as { from?: string; ended?: boolean };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");
  const skipped = useRef(false);
  useEffect(wake, []);

  /* Back to the page that was asked for, or the chosen start page. */
  const home = START_PAGES[(portalData.preferences[0] as MySettings).start] ?? "/dashboard";
  if (signedIn()) return <Navigate to={from ?? home} replace />;

  const enter = () => { signIn(); navigate(from ?? home, { replace: true }); };
  /* A staff account opens the real data. Any other email and password opens the sample data. */
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setSlow(false); skipped.current = false;
    const timer = setTimeout(() => setSlow(true), 5000);
    let problem: ApiError | undefined;
    try { await serverLogin(email, password); } catch (err) { problem = err as ApiError; }
    clearTimeout(timer);
    if (skipped.current) return dropTokens();
    /* Real accounts that can't be used right now: locked, switched off or not activated. */
    if (problem && ["86", "87", "91"].includes(problem.code)) { setError(problem.message); return setBusy(false); }
    if (problem) dropTokens();
    enter();
  }
  const skip = () => { skipped.current = true; dropTokens(); enter(); };

  return (
    <AuthShell title="Log in to Skygrit">
        {ended && <p role="status" className="mt-8 rounded-lg bg-brand-soft px-4 py-3 text-[13px] text-ink-2">Your session has ended. Log in to carry on.</p>}
        <form onSubmit={submit}>
          <div className="mt-9 space-y-6">
            <Input label="Email" type="email" autoComplete="username" placeholder="name@airline.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="relative">
              <Link to="/forgot-password" className="absolute top-0 right-0 font-medium text-brand hover:underline">Forgot password?</Link>
              <Labeled label="Password">{(id) => (
                <span className="relative block">
                  <input id={id} type={show ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 w-full rounded-lg border border-[#d9dde1] px-4 pr-12 placeholder:text-[#7a8287] focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" />
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-ink-2">{show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button>
                </span>)}
              </Labeled>
            </div>
          </div>
          <FormError>{error}</FormError>
          {busy && slow && <p role="status" className="mt-4 rounded-lg bg-brand-soft px-4 py-3 text-[13px] text-ink-2">The server is starting. This can take a minute. <button type="button" onClick={skip} className="font-semibold text-brand underline">Open sample data now</button></p>}
          <Button type="submit" look="primary" busy={busy} disabled={!email || !password} className="mt-8 h-14 w-full text-base">Log in</Button>
        </form>
    </AuthShell>
  );
}
