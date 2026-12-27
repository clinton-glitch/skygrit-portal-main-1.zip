/* What the airline gives passengers while they wait, from NCAA Part 19 (sections 19.6, 19.7, 19.9 and 19.10). */
export const CARE_TYPES = ["Refreshments", "Meal", "Hotel", "Airport Transport", "Calls, SMS & Emails", "Refund Option"];

type Row = { label: string; after: string; values: boolean[] };
const row = (label: string, after: string, ...gives: string[]): Row => ({ label, after, values: CARE_TYPES.map((c) => gives.includes(c)) });

export const careRules = (route: string): Row[] => [
  ...(route === "Domestic"
    ? [row("Delay", "2 hours", "Refreshments"), row("Long delay", "3 hours", "Refund Option"), row("Late-night delay", "10:00 PM", "Hotel", "Airport Transport")]
    : [row("Delay", "2 hours", "Calls, SMS & Emails"), row("Long delay", "4 hours", "Meal"), row("Extended delay", "6 hours", "Hotel", "Airport Transport")]),
  row("Cancelled, new flight next day", "Any time", "Hotel", "Airport Transport"),
];
