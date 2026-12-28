import { currentStaff, portalData } from "../mockData/portalData";
import { live, serverLogout, serverUser } from "./http";
import type { AirlineSettings } from "../types";

/* Who may see the portal's pages. The session is shared by every tab in this browser and ends after the time set in
   Settings, General, with no activity. The server's tokens are kept in http.ts, and nobody is signed in without them. */
const KEY = "skygrit-staff";
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return memory; } };
let memory = 0; // used when the browser blocks storage
const write = (at: number) => { memory = at; try { if (at) localStorage.setItem(KEY, String(at)); else localStorage.removeItem(KEY); } catch { /* memory is enough for this tab */ } };

/* "30 minutes" or "1 hour" in milliseconds. */
export function idleLimit() {
  const text = portalData.preferences.map((p) => (p as AirlineSettings).signOut).find(Boolean) ?? "30 minutes";
  return (Number.parseInt(text) || 30) * (/hour/.test(text) ? 3_600_000 : 60_000);
}
export const signedIn = () => { const last = read(); return live() && last > 0 && Date.now() - last < idleLimit(); };
export const signIn = () => write(Date.now());
export const signOut = () => { write(0); serverLogout(); };
/* Who is signed in. The sample staff member when nobody has really signed in. */
export function staff() {
  const u = serverUser();
  if (!u) return { ...currentStaff, airline: "" };
  const names = u.fullName.trim().split(/\s+/);
  return { name: u.fullName, first: names[0], initials: [names[0], names.length > 1 ? names[names.length - 1] : ""].map((n) => n.charAt(0)).join("").toUpperCase(), role: u.role.replace(/_/g, " ").toLowerCase().replace(/(^| )[a-z]/g, (c) => c.toUpperCase()), airline: u.tenant.name };
}
/* Any use of the portal keeps the session going. Written at most every few seconds. */
export const stayActive = () => { if (signedIn() && Date.now() - read() > 5_000) write(Date.now()); };
export const SESSION_KEY = KEY;
