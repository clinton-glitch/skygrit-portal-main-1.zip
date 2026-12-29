import { useState } from "react";

/* Requests deleted from the Requests table. The server can't delete a request, so they are only hidden in this browser.
   The request itself, its payments and its history stay on the server. */
const KEY = "skygrit-deleted-requests";
function read(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function useDeletedRequests() {
  const [ids, setIds] = useState(read);
  const save = (next: string[]) => {
    setIds(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* the browser blocks storage, so this lasts until the page is closed */ }
  };
  /* Reads again first, so a request deleted in another tab stays deleted. */
  return { ids, remove: (id: string) => save([...new Set([...read(), ...ids, id])]), restore: () => save([]) };
}
