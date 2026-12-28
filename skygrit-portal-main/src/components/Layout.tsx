import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Headbar from "./Headbar";
import { signOut, staff } from "../lib/session";
import { view } from "../lib/view";
import { useData } from "../lib/useData";
import type { Dashboard } from "../types";

export default function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mini, setMini] = useState(() => view().menu === "Icons only");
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
          <Outlet />
        </main>
      </div>
    </div>
  );
}
