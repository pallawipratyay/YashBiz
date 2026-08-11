import { useEffect, useState } from 'react';
import { Building2, CalendarDays, CheckCircle2, Search, Shield, Trash2, UserPlus, Users, X, XCircle } from 'lucide-react';
import api, { apiError } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import Modal from '../components/ui/Modal';
import { toast } from '../components/ui/Toast';
import Field from '../components/ui/Field';
import Spinner from '../components/ui/Spinner';

const ROLES = ['hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'];
const ROLE_LABEL = { hr: 'HR', sales_manager: 'Sales Manager', sales_executive: 'Sales Executive', marketing_manager: 'Marketing Manager', accountant: 'Accountant', employee: 'Employee', admin: 'Admin' };
const initialUserForm = { name: '', email: '', password: '', role: 'employee', isActive: true, phone: '' };
const fmtDate = (v) => { try { return new Date(v).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' }); } catch { return '—'; } };

const RowBadge = ({ label, tone = 'slate' }) => {
  const toneClass = {
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
    slate: 'bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }[tone] || 'bg-slate-50 text-slate-600';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${toneClass}`}>{label}</span>;
};

const roleTone = (role) => ({ hr: 'indigo', sales_manager: 'blue', sales_executive: 'violet', marketing_manager: 'amber', accountant: 'emerald', employee: 'slate', admin: 'rose' }[role] || 'slate');

function StatCard({ icon: Icon, label, value, hint, tone = 'blue' }) {
  const toneClass = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }[tone];
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-black tracking-tight text-slate-900 dark:text-white">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
        </div>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${toneClass}`}><Icon className="h-5 w-5" /></span>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [openCreate, setOpenCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialUserForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/account/users');
      setUsers(data?.data?.users || []);
    } catch (err) {
      toast(apiError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    const matchesQ = !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || `${!!u.isActive}` === statusFilter;
    return matchesQ && matchesRole && matchesStatus;
  });

  const counts = {
    total: users.length,
    active: users.filter((u) => u.isActive).length,
    inactive: users.filter((u) => !u.isActive).length,
    admins: users.filter((u) => u.role === 'admin').length,
  };

  const openCreateUser = () => { setForm({ ...initialUserForm }); setErrors({}); setEditing(null); setOpenCreate(true); };
  const openEditUser = (u) => { setForm({ _id: u._id || u.id, name: u.name, email: u.email, role: u.role, isActive: u.isActive, phone: u.phone || '', password: '' }); setErrors({}); setEditing(u); setOpenCreate(true); };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full Name is required';
    if (!form.email.trim()) e.email = 'Work Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email';
    if (!editing && (!form.password || form.password.length < 8)) e.password = 'Password must be at least 8 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editing) {
        const payload = { name: form.name, email: form.email, role: form.role, isActive: form.isActive, phone: form.phone };
        await api.put(`/account/users/${form._id}`, payload);
        toast('User updated');
      } else {
        await api.post('/account/users', form);
        toast('User created');
      }
      setOpenCreate(false);
      setEditing(null);
      await loadUsers();
    } catch (err) {
      const data = err?.response?.data;
      if (data?.errors) setErrors(data.errors);
      toast(apiError(err), 'error');
    } finally { setSaving(false); }
  };

  const toggleActive = async (u) => {
    try {
      await api.patch(`/account/users/${u._id || u.id}/role`, { role: u.role, isActive: !u.isActive });
      toast(u.isActive ? 'User deactivated' : 'User activated');
      await loadUsers();
    } catch (err) { toast(apiError(err), 'error'); }
  };

  const changeRole = async (u, role) => {
    try {
      await api.patch(`/account/users/${u._id || u.id}/role`, { role, isActive: u.isActive });
      toast('Role updated');
      await loadUsers();
    } catch (err) { toast(apiError(err), 'error'); }
  };

  const confirmDelete = async () => {
    if (!confirming) return;
    try {
      await api.delete(`/account/users/${confirming._id || confirming.id}`);
      toast('User deleted');
      await loadUsers();
    } catch (err) { toast(apiError(err), 'error'); }
    finally { setConfirming(null); }
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 p-4 md:p-6 lg:p-8">
      <PageHeader
        eyebrow="Admin"
        title="Users"
        description="Manage users, roles and access for the YashBiz Marketing workspace."
        icon={Users}
        actions={<button onClick={openCreateUser} className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[var(--accent)]/20 transition hover:opacity-95"><UserPlus className="h-4 w-4" /> Add User</button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total users" value={counts.total} tone="blue" hint="All workspace accounts" />
        <StatCard icon={CheckCircle2} label="Active" value={counts.active} tone="emerald" hint="Active accounts" />
        <StatCard icon={XCircle} label="Inactive" value={counts.inactive} tone="rose" hint="Deactivated accounts" />
        <StatCard icon={Shield} label="Admins" value={counts.admins} tone="amber" hint="Exactly one Admin allowed" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 md:p-6">
        <div className="grid gap-3 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or email…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
          </div>
          <div className="md:col-span-3">
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              <option value="all">All roles</option>
              <option value="admin">Admin</option>
              {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              <option value="all">All status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div className="md:col-span-2 md:text-right">
            <button onClick={loadUsers} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 md:w-auto">Refresh</button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500"><span className="inline-flex items-center gap-2"><Spinner className="border-slate-400 border-t-transparent" /> Loading users…</span></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="6" className="px-4 py-10 text-center text-sm text-slate-500">No users match your filters.</td></tr>
              ) : filtered.map((u) => {
                const uid = u._id || u.id;
                const isAdminUser = u.role === 'admin';
                return (
                  <tr key={uid} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-sm font-black text-[var(--accent)]">{u.name?.charAt(0)?.toUpperCase() || '?'}</div>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="px-4 py-3">
                      {isAdminUser ? (
                        <RowBadge tone="rose" label="Admin" />
                      ) : (
                        <select value={u.role} onChange={(e) => changeRole(u, e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold capitalize outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-900">
                          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"><CheckCircle2 className="h-3 w-3" /> Active</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"><XCircle className="h-3 w-3" /> Inactive</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"><CalendarDays className="h-3.5 w-3.5" /> {fmtDate(u.createdAt || u.created_at || Date.now())}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEditUser(u)} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20">Edit</button>
                        <button onClick={() => toggleActive(u)} disabled={isAdminUser} className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${isAdminUser ? 'opacity-40 cursor-not-allowed' : ''} ${u.isActive ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20'}`}>{u.isActive ? 'Deactivate' : 'Activate'}</button>
                        <button onClick={() => setConfirming(u)} disabled={isAdminUser} className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${isAdminUser ? 'opacity-40 cursor-not-allowed' : ''} bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20`}><Trash2 className="inline h-3.5 w-3.5" /> Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={openCreate}
        title={editing ? 'Edit user' : 'Add user'}
        onClose={() => { setOpenCreate(false); setEditing(null); }}
        footer={
          <>
            <button onClick={() => { setOpenCreate(false); setEditing(null); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">Cancel</button>
            <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[var(--accent)]/20 transition hover:opacity-95 disabled:opacity-60">{saving ? <Spinner /> : <CheckCircle2 className="h-4 w-4" />} {editing ? 'Save changes' : 'Create user'}</button>
          </>
        }
      >
        <form onSubmit={save} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Full Name" error={errors.name}>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" placeholder="e.g. Jane Doe" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Work Email" error={errors.email}>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" placeholder="name@company.com" />
              </Field>
            </div>
            {!editing && (
              <div className="sm:col-span-2">
                <Field label="Password" error={errors.password} hint="At least 8 characters. The user can change this later.">
                  <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" placeholder="Minimum 8 characters" />
                </Field>
              </div>
            )}
            <div>
              <Field label="Phone (optional)">
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" placeholder="+1 555 123 4567" />
              </Field>
            </div>
            <div>
              <Field label="Role">
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Status">
                <select value={form.isActive ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent)]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </Field>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!confirming}
        title="Delete user?"
        onClose={() => setConfirming(null)}
        footer={
          <>
            <button onClick={() => setConfirming(null)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">Cancel</button>
            <button onClick={confirmDelete} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700">Delete user</button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">You are about to permanently delete the user account for:</p>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose-100 text-sm font-black text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">{confirming?.name?.charAt(0)?.toUpperCase()}</div>
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-100">{confirming?.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{confirming?.email}</p>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">This action cannot be undone. Their active sessions will be signed out immediately.</p>
        </div>
      </Modal>
    </div>
  );
}
