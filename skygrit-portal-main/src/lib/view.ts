/* Choices about how the portal looks on this device. The server has no place for them, so the browser keeps them. */
export interface View {
  start: string;
  menu: string;
  signOut: string;
}
const KEY = "skygrit-view";
const START: View = { start: "Dashboard", menu: "Icons and names", signOut: "30 minutes" };
let memory = START; // used when the browser blocks storage
export function view(): View {
  try {
    return { ...START, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<View>) };
  } catch {
    return memory;
  }
}
export function setView(change: Partial<View>) {
  memory = { ...view(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* memory is enough for this tab */
  }
}
