import { live } from "./http";
import { sample } from "./sample";
import { server } from "./server";

/* Every page loads and saves through here. After a real sign-in the areas below use the Skygrit server, so changes reach passengers.
   Everything else, and everything without a sign-in, uses the sample data in sample.ts, which resets when the page is refreshed.
   To connect another area, add it to server.ts and to these two lists. */
const AREAS = ["clients", "units", "passengers", "lists", "requests", "dashboard"];
const PAGES = [/^\/dashboard/, /^\/requests/, /^\/clients(?!\/approvals)/, /^\/passengers/, /^\/settings\/(lists|password)/, /^\/(manual|help)/];

/* Whether a page shows real data, for the note at the top. */
export const connected = (pathname: string) => live() && PAGES.some((p) => p.test(pathname));

/* Links in emails always belong to a real account, so those use the server without a sign-in. */
const pick = (path: string) => { const area = path.split("/")[1].split("?")[0]; return area === "auth" || (live() && AREAS.includes(area)) ? server : sample; };
export const api = {
  get: <T,>(path: string): Promise<T> => pick(path).get<T>(path),
  post: <T,>(path: string, body: object): Promise<T> => pick(path).post<T>(path, body),
  put: <T,>(path: string, body: object): Promise<T> => pick(path).put<T>(path, body),
  del: (path: string): Promise<unknown> => pick(path).del(path),
};
