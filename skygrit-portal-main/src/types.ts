/* The states in the "Skygrit Standard States" document. Approved means it has been paid or arranged; Approved, Declined and Cancelled are final.
   Queue and Review wait for a person. Cancelled is ours: the passenger withdrew the request.
   The server's APPROVED and PROCESSING are In Progress here, SUCCESSFUL is Approved and FAILED is Declined. */
export type Status = "Pending" | "Queue" | "In Progress" | "Review" | "Approved" | "Declined" | "Cancelled";
export interface Field { label: string; value: string }
export interface Section { title: string; fields?: Field[]; note?: Field; compare?: { title: string; tone: "red" | "green"; fields: Field[] }[] }

export interface RequestRow {
  id: string; date: string; customer: string; type: string; email: string; phone: string; amount: number; unit: string;
  status: Status; /* The same as the request ID. Only refunds have one. */ refundId: string | null; refundValue: number | null;
}
export interface Payment {
  automatic: boolean; canPay: boolean; canRetry: boolean; moving: boolean; blocked: string | null;
  attempts: { status: "QUEUED" | "SENDING" | "PENDING" | "UNKNOWN" | "SUCCESSFUL" | "FAILED"; amount: number; reference: string | null; bankName: string | null; reason: string | null; by: string; at: string }[];
}
export interface RequestDetail extends RequestRow {
  /* The client the passenger booked under (an agent, a company or a general client). Null when the airline's data doesn't say. */
  clientId: string | null;
  /* The policy that worked out this request. */
  policyId: string | null;
  sections: Section[];
  fare?: { base: number; taxes: number; fuel: number; service: number; ancillary: number; total: number };
  history: { title: string; by: string; at: string; result?: string; note?: string }[];
  messages: { from: "customer" | "staff"; text: string; at: string }[];
  documents: { id?: string; name: string; size: string; at: string }[];
  verification: { verifier: string; comment: string; at: string; approver?: string; approverComment?: string; approvedAt?: string } | null;
  /* Set once staff approve: who the request was sent to. Then what was arranged, or why it couldn't be done. */
  processing?: { handler: string; by: string; at: string };
  arranged?: Record<string, string>;
  failure?: string;
  /* How the money reaches the passenger's bank account. Not set when the request pays nothing or gave no account, or the airline pays outside Skygrit. */
  payment?: Payment;
}
export interface Dashboard {
  totals: { refunds: number; pending: number; cancellations: number; settled: number };
  /* Percent against the 30 days before. Only the server sends these. */
  changes?: { refunds: number | null; cancellations: number | null; settled: number | null };
  pending: RequestRow[];
  activity: Activity[];
}
export interface Client {
  /* Specific is one named client. General covers every client of one kind, and the server creates its name. */
  management: "Specific" | "General";
  id: string; name: string; account: string; email: string; type: string; unit: string; category: string; fares: string; updated: string; status: string;
  workflow: { options: string[]; mode: "semi" | "full"; involuntary: boolean; voluntary: boolean; retry: "manual" | "automated" | "both"; pay: "automatic" | "manual"; /* When passengers can cancel their own request. "sent": any time before it is sent out. */ cancel: { until: "never" | "sent" | "hours"; hours: number } };
  /* What limits an option once it is ticked. hidden is true when no passenger of this client can see it. */
  limits?: Record<string, { text: string; hidden: boolean }>;
}
export interface Unit { id: string; name: string; code: string; clients: number; description: string; status: "Active" | "Inactive" }
export interface User { id: string; name: string; email: string; role: string; status: "Active" | "Inactive" | "Invited" | "Locked" }
export interface Passenger {
  id: string; pnr: string; ticket: string; first: string; last: string; email: string; phone: string; flight: string; from: string; to: string; departs: string;
  disruption: string; cabin: string; ticketClass: string; status: "Active" | "Inactive"; updated: string;
  /* Domestic, International or Regional, and the client booked under. Empty when the airline didn't say. Together with the cabin they decide the policy. */
  flightType: string; clientId: string;
}
/* order is the place in the list, starting at 1. For cabin types a higher number is a higher cabin. */
export interface ListItem { id: string; list: string; label: string; code: string; active: boolean; order: number }
/* A system role comes with Skygrit and can't be changed. users is how many people have the role. */
export interface Role { id: string; name: string; permissions: Record<string, string[]>; system?: boolean; users?: number }
export interface Template {
  id: string; name: string; status: "Published" | "Draft" | "Inactive"; sent: number; usage?: { total: number; sent: number; failed: number; notConfigured: number; queued: number }; updated: string; category: string; client: string; channels: string[]; subject: string; body: string;
  versions: { version: string; note: string; updated: string; by: string }[];
}
export interface Trigger { id: string; name: string; event: string; template: string; channels: string[]; triggeredBy: string; active: boolean; last: string;
  /* The server's event, or the hours before departure. ready is false when the template isn't published. */
  code?: string | null; hours?: number | null; ready?: boolean;
}
export interface Channel {
  id: string; name: string; provider: string; fromEmail?: string; fromName?: string; replyTo?: string; senderId?: string;
  retries: string; interval: string; rate: string; timeout: string; webhook: string; events: string[];
  /* exists is false until the channel is first saved. Keys are only ever sent, never shown. */
  exists?: boolean; active?: boolean; hasKey?: boolean; hasSecret?: boolean; key?: string; secret?: string; account?: string; host?: string; port?: string;
  today?: { sent: number; failed: number; notSetUp: number; waiting: number };
}
export interface Policy {
  id: string; name: string; status: "Active" | "Inactive" | "Draft"; summary: string; updated: string; priority?: number; disruption?: string; description: string; route: string; cabin: string; client: string; classes: string[];
  matrix: { category: string; rows: { label: string; values: boolean[] }[] }[];
  refund: Record<string, { label: string; values: string[] }[]>;
  reprotection: Record<"inbound" | "outbound", { partner: string; values: string[]; status: string }[]> & {
    /* Cabin changes on outbound requests. rate is what the marketing carrier pays or refunds. */
    upgrades: { to: string; partner: string; rate: string }[];
    downgrades: { to: string; rate: string }[];
  };
  compensation: { rows: { label: string; values: string[] }[]; applies: Record<string, boolean>; excluded: Record<string, boolean>; requirements: Record<string, boolean> };
  care: { label: string; after: string; values: boolean[] }[];
}
export interface Activity { kind: "cancel" | "policy" | "other"; title: string; text: string; at: string }
export interface AuditEntry { user: string; activity: string; description: string; kind: "user" | "policy"; at: string }
export interface Delivery { id: string; template: string; recipient: string; channel: string; status: string; sentAt: string; reason?: string }
export type ApprovalLevel = { name: string; approver: "Department" | "User"; target: string };
export interface Setting { id: string; rows?: string[][]; type?: string; notify?: boolean; levels?: ApprovalLevel[] }

export interface SupportRequest { id: string; subject: string; module: string; priority: string; details: string; status: string; updated: string; reply?: string }
export interface MySettings { id: string; start: string; menu: string; approvals: boolean; policies: boolean; weekly: boolean }
export interface AirlineSettings { id: string; zone: string; dates: string; currency: string; signOut: string }
