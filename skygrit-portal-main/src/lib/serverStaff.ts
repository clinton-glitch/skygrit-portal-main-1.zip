import type { AuditEntry, Role, User } from "../types";
import { http } from "./http";
import { all, number, send, stamp, words } from "./serverShared";
import type { Area } from "./serverShared";

/* Users, roles, approval levels and the audit trail. */

interface ApiUser {
  id: number;
  email: string;
  fullName: string;
  role: string;
  departmentId: number | null;
  status: "PENDING_ACTIVATION" | "ACTIVE" | "INACTIVE" | "LOCKED";
  lastLoginAt: string | null;
}
const STATUS = { PENDING_ACTIVATION: "Invited", ACTIVE: "Active", INACTIVE: "Inactive", LOCKED: "Locked" } as const;
/* POLICY_MANAGER is shown as Policy Manager. */
const roleCode = (name: string) => name.trim().toUpperCase().replace(/\s+/g, "_");
const toUser = (u: ApiUser): User => ({
  id: `USR-${u.id}`,
  name: u.fullName,
  email: u.email,
  role: words(u.role),
  status: STATUS[u.status] ?? "Inactive",
});
interface Sent {
  deliveryStatus: string;
  message: string;
}
const users = async () => (await all<ApiUser>("/users")).map(toUser);

interface Permission {
  code: string;
  name: string;
  module: string;
}
interface ApiRole {
  id: number;
  name: string;
  systemRole: boolean;
  users: number;
  authorities: Permission[];
}
const grouped = (list: Permission[]) => {
  const out: Record<string, string[]> = {};
  for (const p of list) (out[p.module] ??= []).push(p.name);
  return out;
};
const toRole = (r: ApiRole): Role => ({
  id: `ROLE-${r.id}`,
  name: words(r.name),
  permissions: grouped(r.authorities),
  system: r.systemRole,
  users: r.users,
});
const permissions = () => http<Permission[]>("/roles/authorities");
async function permissionCodes(chosen: Record<string, string[]>) {
  const known = await permissions();
  return known.filter((p) => chosen[p.module]?.includes(p.name)).map((p) => p.code);
}

interface Level {
  name: string;
  approverType: "DEPARTMENT" | "USER" | "ANY_AUTHORISED_USER";
  departmentId?: number | null;
  userId?: number | null;
}
interface Flow {
  resolutionOptions: object;
  flowType: string;
  showRefundForInvoluntary: boolean;
  retryMethod: string;
  approvalMode: "DEPENDENT" | "INDEPENDENT";
  notifyApprovers: boolean;
  levels: Level[] | null;
}
interface Department {
  id: number;
  name: string;
  email: string | null;
  status: string;
}
export interface Choice {
  id: string;
  name: string;
}
export interface Approvals {
  id: string;
  type: "dependent" | "independent";
  notify: boolean;
  levels: { name: string; approver: "Department" | "User" | "Anyone"; target: string }[];
  departments: Choice[];
}
const KIND = { DEPARTMENT: "Department", USER: "User", ANY_AUTHORISED_USER: "Anyone" } as const;
const flowPath = (id: string) => (id === "default" ? "/workflows/default" : `/clients/${number(id)}/workflow`);
const departments = async (): Promise<Choice[]> =>
  (await http<Department[]>("/departments")).filter((d) => d.status === "ACTIVE").map((d) => ({ id: String(d.id), name: d.name }));
/* Everyone who can be chosen as an approver. */
const approvers = async (): Promise<Choice[]> =>
  (await users()).filter((u) => u.status === "Active").map((u) => ({ id: number(u.id), name: `${u.name} (${u.email})` }));
async function approvals(id: string): Promise<Approvals> {
  const [flow, choices] = await Promise.all([http<Flow>(flowPath(id)), departments()]);
  return {
    id,
    type: flow.approvalMode === "INDEPENDENT" ? "independent" : "dependent",
    notify: flow.notifyApprovers,
    levels: (flow.levels ?? []).map((l) => ({ name: l.name, approver: KIND[l.approverType], target: String(l.departmentId ?? l.userId ?? "") })),
    departments: choices,
  };
}

interface Event {
  timestamp: string;
  actorType: string;
  actorName: string | null;
  action: string;
  entityType: string | null;
  summary: string | null;
  outcome: string;
}
const ACTORS: Record<string, string> = { STAFF: "Staff", PASSENGER: "Passenger", SYSTEM: "System", ANONYMOUS: "Not signed in" };
/* The newest entries, up to 500. */
async function audit() {
  const page = (n: number) => http<{ content: Event[]; totalPages: number }>(`/audit-events?size=100&page=${n}`);
  const first = await page(0),
    more = await Promise.all(Array.from({ length: Math.min(4, first.totalPages - 1) }, (_, i) => page(i + 1)));
  const events = [first, ...more].flatMap((p) => p.content).filter((e) => e.action !== "TOKEN_REFRESH");
  const who = (e: Event) => e.actorName ?? ACTORS[e.actorType] ?? "System";
  const people = new Map(events.map((e) => [who(e), ACTORS[e.actorType] ?? e.actorType]));
  return {
    users: [...people].map(([name, role]) => ({ name, role })),
    entries: events.map((e): AuditEntry => ({
      user: who(e),
      activity: words(e.action),
      description: `${e.summary ?? ""}${e.outcome === "FAILURE" ? " (refused)" : ""}`.trim(),
      kind: e.entityType?.startsWith("POLICY") || e.action.startsWith("POLICY") ? "policy" : "user",
      at: stamp(e.timestamp),
    })),
  };
}

export const staff: Record<string, Area> = {
  users: {
    get: users,
    post: async ([id, action], body: User) => {
      if (action === "unlock") return toUser(await http<ApiUser>(`/users/${number(id)}/unlock`, send("POST")));
      if (action === "invite") return http<Sent>(`/users/${number(id)}/invitation`, send("POST"));
      const r = await http<{ user: ApiUser; email: Sent }>(
        "/users",
        send("POST", { email: body.email.trim(), fullName: body.name.trim(), role: roleCode(body.role) }),
      );
      return { ...toUser(r.user), invited: r.email.deliveryStatus === "SENT" || r.email.deliveryStatus === "QUEUED" };
    },
    put: async ([id], body: Partial<User>) => {
      const to = `/users/${number(id)}`;
      if (body.name === undefined && body.status)
        return toUser(await http<ApiUser>(`${to}/status`, send("PATCH", { active: body.status === "Active" })));
      return toUser(await http<ApiUser>(to, send("PUT", { fullName: body.name?.trim(), ...(body.role ? { role: roleCode(body.role) } : {}) })));
    },
    del: ([id]) => http(`/users/${number(id)}`, send("DELETE")),
  },
  roles: {
    get: async () => (await http<ApiRole[]>("/roles")).map(toRole),
    post: async (_, body: Role) =>
      toRole(await http<ApiRole>("/roles", send("POST", { name: body.name.trim(), authorities: await permissionCodes(body.permissions) }))),
    put: async ([id], body: Role) =>
      toRole(await http<ApiRole>(`/roles/${number(id)}`, send("PUT", { authorities: await permissionCodes(body.permissions) }))),
    del: ([id]) => http(`/roles/${number(id)}`, send("DELETE")),
  },
  permissions: { get: async () => grouped(await permissions()) },
  approvals: {
    get: ([id]) => approvals(id),
    put: async ([id], body: Approvals) => {
      const now = await http<Flow>(flowPath(id));
      const levels = body.levels.map((l): Level => ({
        name: l.name.trim(),
        approverType: l.approver === "Anyone" ? "ANY_AUTHORISED_USER" : l.approver === "User" ? "USER" : "DEPARTMENT",
        ...(l.approver === "Department" ? { departmentId: Number(l.target) } : l.approver === "User" ? { userId: Number(l.target) } : {}),
      }));
      await http(
        flowPath(id),
        send("PUT", {
          resolutionOptions: now.resolutionOptions,
          flowType: "SEMI_AUTOMATED",
          showRefundForInvoluntary: now.showRefundForInvoluntary,
          retryMethod: now.retryMethod,
          approvalMode: body.type.toUpperCase(),
          notifyApprovers: body.notify,
          levels,
        }),
      );
    },
  },
  approvers: { get: approvers },
  departments: {
    get: departments,
    post: (_, body: { name: string; email: string }) =>
      http("/departments", send("POST", { name: body.name.trim(), email: body.email.trim() || null })),
  },
  audit: { get: audit },
};
