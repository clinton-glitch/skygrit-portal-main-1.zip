import { portalData } from "../mockData/portalData";
import type { AirlineSettings } from "../types";

/* Who may see the portal's pages. The session is shared by every tab in this browser and ends after the time set in
   Settings, General, with no activity. It only keeps people off the pages: the data stays sample data until the server
   checks each sign-in, and then this should hold the server's token. */
const KEY = "skygrit-staff";
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return memory; } };
let memory = 0; // used when the browser blocks storage
const write = (at: number) => { memory = at; try { if (at) localStorage.setItem(KEY, String(at)); else localStorage.removeItem(KEY); } catch { /* memory is enough for this tab */ } };

/* "30 minutes" or "1 hour" in milliseconds. */
export function idleLimit() {
  const text = portalData.preferences.map((p) => (p as AirlineSettings).signOut).find(Boolean) ?? "30 minutes";
  return (Number.parseInt(text) || 30) * (/hour/.test(text) ? 3_600_000 : 60_000);
}
export const signedIn = () => { const last = read(); return last > 0 && Date.now() - last < idleLimit(); };
export const signIn = () => write(Date.now());
export const signOut = () => write(0);
/* Any use of the portal keeps the session going. Written at most every few seconds. */
export const stayActive = () => { if (signedIn() && Date.now() - read() > 5_000) write(Date.now()); };
export const SESSION_KEY = KEY;
