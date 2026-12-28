import type { SupportRequest } from "../types";
import { server } from "./server";

/* Every page loads and saves through here, and everything goes to the Skygrit server.
   The one exception is support requests: the server has no place for them, so staff send them by email
   and My Requests lists the ones written since the page was opened. */
const written: SupportRequest[] = [];
const support = {
  get: () => Promise.resolve([...written]),
  post: (body: object) => {
    const r = {
      ...(body as SupportRequest),
      id: `SUP-${written.length + 1}`,
      status: "Emailed",
      updated: new Date().toLocaleString("sv-SE").slice(0, 16),
    };
    written.unshift(r);
    return Promise.resolve(r);
  },
};
export const api = {
  get: <T>(path: string): Promise<T> => (path === "/support" ? (support.get() as Promise<unknown> as Promise<T>) : server.get<T>(path)),
  post: <T>(path: string, body: object): Promise<T> =>
    path === "/support" ? (support.post(body) as Promise<unknown> as Promise<T>) : server.post<T>(path, body),
  put: <T>(path: string, body: object): Promise<T> => server.put<T>(path, body),
  del: (path: string): Promise<unknown> => server.del(path),
};
