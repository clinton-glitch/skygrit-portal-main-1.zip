/* What the airline gives passengers while they wait. These are starting values that each airline can change. */
export const CARE_TYPES = ["Refreshments", "Meal", "Hotel", "Airport Transport", "Calls, SMS & Emails", "Refund Option"];
/* When care can start: at once, after a delay of some hours, or from a time of night. */
export const CARE_STARTS = ["Any time", "1 hour", "2 hours", "3 hours", "4 hours", "5 hours", "6 hours", "8 hours", "12 hours", "24 hours", "9:00 PM", "10:00 PM", "11:00 PM"];

type Row = { label: string; after: string; values: boolean[] };
const row = (label: string, after: string, ...gives: string[]): Row => ({ label, after, values: CARE_TYPES.map((c) => gives.includes(c)) });

export const careRules = (route: string): Row[] => [
  ...(route === "Domestic"
    ? [row("Delay", "2 hours", "Refreshments"), row("Long delay", "3 hours", "Refund Option"), row("Late-night delay", "10:00 PM", "Hotel", "Airport Transport")]
    : [row("Delay", "2 hours", "Calls, SMS & Emails"), row("Long delay", "4 hours", "Meal"), row("Extended delay", "6 hours", "Hotel", "Airport Transport")]),
  row("Cancelled, new flight next day", "Any time", "Hotel", "Airport Transport"),
];
