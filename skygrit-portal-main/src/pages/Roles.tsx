import { useState } from "react";
import type { FormEvent } from "react";
import { Plus } from "lucide-react";
import { useToast } from "../components/toast";
import { BackLink, Button, ButtonLink, Card, Check, FormError, Input, Loading, Modal, ModalActions, PageHeader } from "../components/ui";
import { api } from "../lib/api";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { Role } from "../types";

function RoleModal({ role, groups, onClose, onSaved }: { role?: Role; groups: Record<string, string[]>; onClose: () => void; onSaved: (m: string) => void }) {
  const { busy, error, save } = useSave();
  const [name, setName] = useState(role?.name ?? "");
  const [p, setP] = useState<Record<string, string[]>>(role?.permissions ?? {});
  const all = Object.entries(groups).every(([k, list]) => list.every((v) => p[k]?.includes(v)));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(async () => {
      const permissions = Object.fromEntries(Object.entries(p).filter(([, v]) => v.length));
      if (!Object.keys(permissions).length) throw new Error("Choose at least one permission.");
      await (role ? api.put(`/roles/${role.id}`, { name, permissions }) : api.post("/roles", { name, permissions }));
      onSaved(role ? "Your changes were saved." : `${name} was added.`);
    });
  };
  return (
    <Modal title={role ? "Edit Role" : "Add Role"} sub={role ? undefined : "Provide required information to create a new role"} onClose={onClose}>
      <form onSubmit={submit}>
        <Input label="Enter role name" placeholder="Enter role name" required disabled={!!role} hint={role ? "A role's name can't be changed." : undefined} value={name} onChange={(e) => setName(e.target.value)} />
        <h3 className="mt-6 text-lg font-semibold">Role Permissions</h3>
        <fieldset className="mt-4"><legend className="sr-only">Every permission</legend><Check label="Check All" checked={all} onChange={(on) => setP(on ? groups : {})} /></fieldset>
        {Object.entries(groups).map(([k, options]) => <fieldset key={k} className="mt-4"><legend className="mb-2 font-semibold">{k}</legend><div className="flex flex-wrap gap-x-5 gap-y-2">{options.map((full) => <Check key={full} label={full} checked={!!p[k]?.includes(full)} onChange={(on) => setP({ ...p, [k]: on ? [...(p[k] ?? []), full] : (p[k] ?? []).filter((x) => x !== full) })} />)}</div></fieldset>)}
        <FormError>{error}</FormError>
        <ModalActions onCancel={onClose}><Button type="submit" look="primary" size="lg" busy={busy}>{role ? "Save Changes" : "Create Role"}</Button></ModalActions>
      </form>
    </Modal>
  );
}

export default function Roles() {
  const toast = useToast();
  const { data, error, reload } = useData<Role[]>("/roles");
  const [edit, setEdit] = useState<Role | "new" | null>(null);
  const { data: groups, error: noGroups, reload: again } = useData<Record<string, string[]>>("/permissions", !!edit);
  if (!data) return <Loading error={error} retry={reload} />;
  return (
    <>
      <PageHeader title="Role Management" sub="Here's a list of all Roles on the system"><BackLink to="/users" /><Button look="primary" onClick={() => setEdit("new")}><Plus className="size-4" aria-hidden />Add New Role</Button></PageHeader>
      <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-4">
        {data.map((r) => (
          <Card key={r.id} className="p-6"><h2 className="text-lg font-semibold">{r.name}</h2><p className="mt-3 font-medium text-ink-2">Total users with this role: {r.users ?? "-"}</p>
            {Object.entries(r.permissions).map(([g, list]) => <div key={g} className="mt-4"><h3 className="font-semibold">{g}</h3><ul className="mt-2 list-disc space-y-1.5 pl-6 text-[13px] text-ink-2">{list.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
            <div className="mt-6 flex gap-3">{!r.system && <Button onClick={() => setEdit(r)}>Edit Roles</Button>}<ButtonLink look="primary" to={`/users?role=${encodeURIComponent(r.name)}`}>View Users</ButtonLink></div>
          </Card>
        ))}
      </div>
      {edit && !groups && <Modal title={edit === "new" ? "Add Role" : "Edit Role"} onClose={() => setEdit(null)}><Loading error={noGroups} retry={again} /></Modal>}
      {edit && groups && <RoleModal groups={groups} role={edit === "new" ? undefined : edit} onClose={() => setEdit(null)} onSaved={(m) => { setEdit(null); toast(m); reload(); }} />}
    </>
  );
}
