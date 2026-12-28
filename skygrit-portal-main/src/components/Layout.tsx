import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Headbar from "./Headbar";
import { connected } from "../lib/api";
import { live } from "../lib/http";
import { signOut, staff } from "../lib/session";
import { useData } from "../lib/useData";
import { portalData } from "../mockData/portalData";
import type { Dashboard, MySettings } from "../types";

export default function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mini, setMini] = useState(() => (portalData.preferences[0] as MySettings).menu === "Icons only");
  const [open, setOpen] = useState(false);
  const { data, reload } = useData<Dashboard>("/dashboard");

  // Keeps the bell count right after a request is approved or declined.
  useEffect(() => { reload(); }, [pathname, reload]);

  return (
    <div className="min-h-screen">
      <Sidebar mini={mini} open={open} onCollapse={() => (window.innerWidth < 1024 ? setOpen(false) : setMini(!mini))} onNavigate={() => setOpen(false)} onLogout={() => { signOut(); navigate("/login", { replace: true }); }} />
      {open && <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-black/50 lg:hidden" />}
      <div className={`print-full transition-[padding] ${mini ? "lg:pl-20" : "lg:pl-[268px]"}`}>
        <Headbar user={staff()} data={data} onMenu={() => setOpen(true)} />
        <main className="px-4 pt-6 pb-14 sm:px-8 2xl:px-[60px]">
          {!connected(pathname) && !/^\/(manual|help)/.test(pathname) && <p role="note" className="no-print mb-5 rounded-lg bg-[#fff8c9] px-4 py-2.5 text-[13px] text-[#7a4a00]">Sample data. Changes here don't reach passengers.{!live() && <> <Link to="/login" onClick={signOut} className="font-semibold underline">Log in</Link></>}</p>}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
