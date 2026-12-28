/* Calls to the Skygrit server, and the signed-in staff member's tokens. */
const BASE = `${(import.meta.env.VITE_API_URL as string | undefined) ?? "https://skygrit-backend-service.onrender.com"}/api/v1`;

export interface ServerUser { id: number; email: string; fullName: string; role: string; authorities: string[]; tenant: { name: string; airlineCode: string; defaultCurrency: string; timezone: string } }
interface Tokens { access: string; refresh: string; user: ServerUser }
interface TokenResponse { accessToken: string; refreshToken: string; user: ServerUser }

export class ApiError extends Error {
  status: number; code: string; details: unknown;
  constructor(message: string, status = 0, code = "", details: unknown = null) { super(message); this.status = status; this.code = code; this.details = details; }
}

/* Every tab shares the tokens, and any tab can renew them, so they are always read fresh. */
const KEY = "skygrit-staff-server";
let memory: Tokens | null = null; // used when the browser blocks storage
function read(): Tokens | null { try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Tokens | null; } catch { return memory; } }
function write(t: Tokens | null) { memory = t; try { if (t) localStorage.setItem(KEY, JSON.stringify(t)); else localStorage.removeItem(KEY); } catch { /* memory is enough for this tab */ } }
const keep = (r: TokenResponse) => write({ access: r.accessToken, refresh: r.refreshToken, user: r.user });

/* True after a real sign-in. Without one the portal shows sample data. */
export const live = () => !!read();
export const serverUser = () => read()?.user;
export const dropTokens = () => write(null);
export const ENDED = "skygrit-staff-ended";
function end(): never { write(null); window.dispatchEvent(new Event(ENDED)); throw new ApiError("Your session has ended. Log in to carry on.", 401, "84"); }

const NOT_READY = "We can't reach the server right now. Please try again in a few minutes.";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* The server sleeps when nobody uses it and can take a minute or more to start. Reading and logging in are safe to repeat,
   so those keep trying. Anything that changes something is sent once. */
async function call(path: string, init: RequestInit, token?: string): Promise<Response> {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string") headers.set("Content-Type", "application/json");
  const repeat = !init.method || path === "/auth/login", giveUp = Date.now() + 3 * 60_000;
  for (let i = 1; ; i++) {
    const again = repeat && Date.now() < giveUp;
    try {
      const res = await fetch(BASE + path, { ...init, headers, signal: AbortSignal.timeout(90_000) });
      if (!again || ![502, 503, 504].includes(res.status)) return res;
    } catch {
      if (!again || !navigator.onLine) throw new ApiError(navigator.onLine ? NOT_READY : "You seem to be offline. Check your internet connection and try again.");
    }
    await wait(Math.min(2000 * i, 8000));
  }
}

async function failure(res: Response) {
  const body = await res.json().catch(() => null) as { message?: string; responseCode?: string; response?: unknown } | null;
  const code = body?.responseCode ?? "";
  if (res.status === 403 && code === "83") return new ApiError(body?.message ?? "Your role doesn't allow this. Ask an administrator.", 403, code);
  if (res.status >= 500) return new ApiError([502, 503, 504].includes(res.status) ? NOT_READY : "Something went wrong on the server. Please try again in a few minutes.", res.status, code);
  return new ApiError(body?.message ?? "That didn't work. Please try again.", res.status, code, body?.response);
}

/* A refresh token works once, and using it twice ends the session, so only one tab at a time may renew. */
async function renew(used: string): Promise<string> {
  const work = async () => {
    const t = read();
    if (!t) return end();
    if (t.access !== used) return t.access; // another call or tab has already renewed it
    const res = await call("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken: t.refresh }) });
    if (res.status === 401) return end();
    if (!res.ok) throw await failure(res);
    const next = ((await res.json()) as { response: TokenResponse }).response;
    if (read()) keep(next); // not when someone logged out meanwhile
    return next.accessToken;
  };
  return navigator.locks ? navigator.locks.request("skygrit-staff-renew", work) as Promise<string> : (renewing ??= work().finally(() => { renewing = null; }));
}
let renewing: Promise<string> | null = null;

/* 401 / 97 means a wrong password, not an ended session. */
const ended = async (res: Response) => res.status === 401 && ((await res.clone().json().catch(() => null)) as { responseCode?: string } | null)?.responseCode !== "97";

async function signedCall(path: string, init: RequestInit) {
  const token = read()?.access;
  if (!token) return end();
  const res = await call(path, init, token);
  if (!(await ended(res))) return res;
  const again = await call(path, init, await renew(token));
  return (await ended(again)) ? end() : again;
}

export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await signedCall(path, init);
  if (!res.ok) throw await failure(res);
  return ((await res.json()) as { response: T }).response;
}
export async function download(path: string) {
  const res = await signedCall(path, {});
  if (!res.ok) throw await failure(res);
  return res.blob();
}
/* For pages that open before anyone is signed in. */
export async function open<T>(path: string, body: object): Promise<T> {
  const res = await call(path, { method: "POST", body: JSON.stringify(body) });
  if (!res.ok) throw await failure(res);
  return ((await res.json()) as { response: T }).response;
}

export const serverLogin = async (email: string, password: string) => keep(await open<TokenResponse>("/auth/login", { email: email.trim(), password }));
export const changePassword = async (currentPassword: string, newPassword: string) => {
  try { keep(await http<TokenResponse>("/auth/password/change", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) })); }
  catch (e) { if (e instanceof ApiError && e.code === "97") throw new ApiError("Your current password isn't right."); throw e; }
};
/* Ends the session on the server too. The portal doesn't wait for it. */
export function serverLogout() {
  const t = read();
  write(null);
  if (t) void call("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: t.refresh }) }, t.access).catch(() => undefined);
}
/* Starts the server while someone is still typing. */
export const wake = () => { void fetch(`${BASE}/auth/me`).catch(() => undefined); };
