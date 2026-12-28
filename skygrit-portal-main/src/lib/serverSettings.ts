import type { AirlineSettings, MySettings } from "../types";
import { http, serverUser } from "./http";
import { send } from "./serverShared";
import type { Area } from "./serverShared";
import { setView, view } from "./view";

/* Settings and the support contact. The start page, side menu and sign-out time are kept in this browser. */

interface Prefs {
  timeZone: string;
  dateFormat: string;
  emailApprovalAlerts: boolean;
}
interface Airline {
  defaultCurrency: string;
  timezone: string;
}
export interface SupportContact {
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  hours: string | null;
  websiteUrl: string | null;
}

const money = (code: string) => {
  try {
    return `${new Intl.DisplayNames("en", { type: "currency" }).of(code)} (${code})`;
  } catch {
    return code;
  }
};
const mine = async (): Promise<MySettings> => {
  const p = await http<Prefs>("/me/preferences"),
    v = view();
  return { id: "me", start: v.start, menu: v.menu, approvals: p.emailApprovalAlerts, policies: false, weekly: false };
};
const airline = async (): Promise<AirlineSettings> => {
  const [t, p] = await Promise.all([http<Airline>("/tenant"), http<Prefs>("/me/preferences")]);
  return {
    id: "airline",
    zone: t.timezone.replace(/_/g, " "),
    dates: p.dateFormat,
    currency: money(t.defaultCurrency ?? serverUser()?.tenant.defaultCurrency),
    signOut: view().signOut,
  };
};

export const settings: Record<string, Area> = {
  preferences: {
    get: async ([id]) => (id === "me" ? mine() : airline()),
    put: async ([id], body: MySettings & AirlineSettings) => {
      await http("/me/preferences", send("PUT", id === "me" ? { emailApprovalAlerts: body.approvals } : { dateFormat: body.dates }));
      setView(id === "me" ? { start: body.start, menu: body.menu } : { signOut: body.signOut });
      return body;
    },
  },
  contact: { get: () => http<SupportContact>("/support") },
};
