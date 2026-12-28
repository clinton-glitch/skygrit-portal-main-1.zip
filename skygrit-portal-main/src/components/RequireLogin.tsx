import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ENDED } from "../lib/http";
import { SESSION_KEY, signOut, signedIn, stayActive } from "../lib/session";

/* Sends anyone who isn't signed in to the login page, and brings them back to the page they asked for. */
export default function RequireLogin() {
  const { pathname, search } = useLocation();
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const check = () => { if (!signedIn()) { signOut(); setEnded(true); } };
    const refused = () => { signOut(); setEnded(true); }; // the server ended the session
    const other = (e: StorageEvent) => { if (e.key === SESSION_KEY || e.key === null) check(); }; // logged out in another tab
    const use = () => { check(); stayActive(); };
    const timer = setInterval(check, 15_000);
    const uses = ["pointerdown", "keydown", "scroll", "visibilitychange"];
    uses.forEach((u) => document.addEventListener(u, use, true));
    window.addEventListener("storage", other);
    window.addEventListener(ENDED, refused);
    window.addEventListener("pageshow", check); // the Back button after logging out
    return () => { clearInterval(timer); uses.forEach((u) => document.removeEventListener(u, use, true)); window.removeEventListener("storage", other); window.removeEventListener(ENDED, refused); window.removeEventListener("pageshow", check); };
  }, []);

  if (ended || !signedIn()) return <Navigate to="/login" replace state={{ from: pathname + search, ended }} />;
  return <Outlet />;
}
