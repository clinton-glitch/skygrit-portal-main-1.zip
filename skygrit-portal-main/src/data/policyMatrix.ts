/* The categories and sub-categories a policy matrix can use. Staff pick from these and can't type their own.
   To offer a new sub-category, add it here. */
export const POLICY_CATEGORIES: Record<string, string[]> = {
  "Ticket sales (booking source)": ["Direct sale from airline", "Indirect sales (OTAs, GDS, Agencies)"],
  "Refund Ticket Type": ["Refundable"], // Not ticked means non-refundable.
  Trip: ["One-Way", "Round-trip", "Multi-city"],
  "Passenger Type": ["Adult", "Child", "Infant"],
  Waiver: ["Waiver"],
  "Ticket Type": ["Group", "Individual"],
};
