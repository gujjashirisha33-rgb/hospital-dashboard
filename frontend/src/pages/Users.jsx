import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import { getUsers, createUser, updateUser, deleteUser } from "../api/users.js";

const ROLES = ["All", "Admin", "Doctor", "Receptionist", "Pharmacist", "Lab Technician"];
const ROLE_BADGE = {
  Admin: "bg-purple-50 text-purple-700",
  Doctor: "bg-teal-50 text-teal-700",
  Receptionist: "bg-blue-50 text-blue-700",
  Pharmacist: "bg-amber-50 text-amber-700",
  "Lab Technician": "bg-pink-50 text-pink-700",
};
const EMPTY = { name: "", email: "", phone: "", role: "Receptionist", status: "Active", password: "" };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = (q = search, role = roleFilter) =>
    getUsers(q, role).then(setUsers).catch((e) => setError(e.message));

  useEffect(() => { load("", "All"); }, []);
  useEffect(() => {
    const t = setTimeout(() => load(search, roleFilter), 300);
    return () => clearTimeout(t);
  }, [search, roleFilter]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (u) => { setForm({ ...EMPTY, ...u, password: "" }); setEditing(u.id); setError(""); };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (editing === 0) await createUser(form);
      else await updateUser(editing, form);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (u) => {
    try {
      await updateUser(u.id, { ...u, status: u.status === "Active" ? "Inactive" : "Active" });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete user ${u.name}?`)) return;
    try {
      await deleteUser(u.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or phone…"
            className="w-full sm:w-72 px-4 py-2 rounded-lg border border-teal-100 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-teal-100 bg-white text-sm"
          >
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
          + Add user
        </button>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink/50 border-b border-teal-100">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{u.phone || "—"}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${ROLE_BADGE[u.role] || "bg-gray-100 text-gray-600"}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleStatus(u)}
                    title="Click to toggle"
                    className={`text-xs px-2 py-1 rounded-full font-medium transition-colors ${
                      u.status === "Active" ? "bg-green-50 text-green-700 hover:bg-green-100" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                  >
                    {u.status}
                  </button>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <EditIcon onClick={() => openEdit(u)} />
                  <DeleteIcon onClick={() => remove(u)} />
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-ink/50">No users found. Add the first one.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal title={editing === 0 ? "Add user" : "Edit user"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full name *"><input className="input" value={form.name} onChange={set("name")} /></Field>
          <Field label="Email *"><input type="email" className="input" value={form.email} onChange={set("email")} /></Field>
          <Field label="Phone"><input className="input" value={form.phone || ""} onChange={set("phone")} /></Field>
          <Field label="Role">
            <select className="input" value={form.role} onChange={set("role")}>
              {ROLES.filter((r) => r !== "All").map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className="input" value={form.status} onChange={set("status")}>
              <option>Active</option><option>Inactive</option>
            </select>
          </Field>
          <Field label={editing === 0 ? "Password (default: medicare123)" : "New password (leave blank to keep)"}>
            <input type="password" className="input" value={form.password} onChange={set("password")}
              placeholder={editing === 0 ? "medicare123" : "••••••••"} />
          </Field>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !form.name || !form.email}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save user"}
          </button>
        </div>
      </Modal>

      <style>{`.input{width:100%;padding:0.5rem 0.75rem;border-radius:0.5rem;border:1px solid #D3ECEA;background:#fff}.input:focus{outline:2px solid #0E7C7B;outline-offset:0}`}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-ink/60 mb-1">{label}</span>
      {children}
    </label>
  );
}
