import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "../components/AuthShell";
import { Button, Input, Labeled } from "../components/ui";
import { START_PAGES } from "../lib/tabs";
import { portalData } from "../mockData/portalData";
import type { MySettings } from "../types";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const me = portalData.preferences[0] as MySettings;
    navigate(START_PAGES[me.start] ?? "/dashboard");
  }

  return (
    <AuthShell title="Log in to Skygrit" text="Enter your work email and password to continue.">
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
          <Button type="submit" look="primary" disabled={!email || !password} className="mt-8 h-14 w-full text-base">Log in</Button>
        </form>
    </AuthShell>
  );
}
