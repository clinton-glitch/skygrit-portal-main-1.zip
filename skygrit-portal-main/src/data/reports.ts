import type { Range } from "../lib/format";

/* The shape of a report page. The figures come from serverReports.ts. */
export type StatTuple = [label: string, value: string, icon: string, tone: "blue" | "green" | "yellow" | "red"];
type Block =
  | { kind: "units"; title: string; units: { name: string; badge?: string; items: [label: string, value: string, color?: string][] }[] }
  | { kind: "table"; title: string; head: string[]; rows: string[][]; filter?: { column: number; options: string[] }; more?: string };
/* dates says which date the filter uses. range is the dates these figures are for. */
export interface Report { stats: StatTuple[]; columns?: 3; blocks: Block[]; dates: string; range?: Range }
export const REPORT_TABS = ["Overview", "Cancellations", "Refund", "Settlements", "Communication", "Compliance", "Accommodation", "Rebooking", "Reprotection"];
