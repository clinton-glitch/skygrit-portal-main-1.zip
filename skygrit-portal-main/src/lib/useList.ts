import type { ListItem } from "../types";
import { useData } from "./useData";

/* One of the lists from Settings, Lists. all is in order (cabins: lowest first) and includes choices that are switched off.
   active holds the names that can be chosen now. all is undefined while it loads. */
export function useList(name: string, needed = true) {
  const { data } = useData<ListItem[]>(`/lists/${encodeURIComponent(name)}`, needed);
  const all = data?.slice().sort((a, b) => a.order - b.order);
  return { all, active: all?.filter((x) => x.active).map((x) => x.label) ?? [] };
}

/* Keeps a saved value in a dropdown after it has been switched off in Settings. */
export const withCurrent = (options: string[], value: string) => (value && !options.includes(value) ? [...options, value] : options);
