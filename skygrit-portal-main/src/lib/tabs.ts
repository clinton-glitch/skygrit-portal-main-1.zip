import { useLocation, useNavigate } from "react-router-dom";

export const REQUEST_TABS = ["All", "Cancellation", "Accommodation", "Rebooking", "Reprotection", "Compensation"];
export const CLIENT_TABS = ["All", "Indirect Sales", "Corporate", "Non-Corporate"];
export const HELP_TABS = ["FAQs", "Self-Service", "Contact Us", "My Requests"];
export const SETTINGS_TABS = ["Preferences", "Password", "General", "Lists"];

/* The pages someone can choose to see first after logging in. */
export const START_PAGES: Record<string, string> = { Dashboard: "/dashboard", Requests: "/requests", "Client Management": "/clients", "Policy Management": "/policies", "Reports & Analytics": "/reports" };

/* "Indirect Sales" becomes "indirect-sales". */
export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* Keeps the open tab in the address. The first tab uses the plain address, the others add their name:
   /clients, /clients/indirect-sales. Every address also needs a route in App.tsx. */
export function useTab(items: string[], base: string): [string, (tab: string) => void] {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const part = pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1).split("/")[0] : "";
  const tab = items.find((t) => slug(t) === part) ?? items[0];
  return [tab, (t) => navigate((t === items[0] ? base : `${base}/${slug(t)}`) + search, { state: { keepScroll: true } })];
}
