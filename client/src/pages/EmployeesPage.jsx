import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import EmployeeForm from '../components/employees/EmployeeForm';
import EmployeeTable from '../components/employees/EmployeeTable';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import { toast } from '../components/ui/Toast';
import api, { apiError } from '../lib/api';

const defaultPagination = { page: 1, totalPages: 1, total: 0, hasNextPage: false, hasPrevPage: false };
const statCards = [
  { key: 'totalEmployees', label: 'Total Employees', icon: Users, accent: 'metric-blue' },
  { key: 'activeEmployees', label: 'Active Employees', icon: ShieldCheck, accent: 'metric-emerald' },
  { key: 'inactiveEmployees', label: 'Inactive Employees', icon: Activity, accent: 'metric-sky' },
  { key: 'departments', label: 'Departments', icon: Building2, accent: 'metric-indigo' },
];
const roleOptions = ['', 'admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'];
const today = new Date().toISOString().slice(0, 10);
const monthKey = new Date().toISOString().slice(0, 7);

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '--' : date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
};

const formatCurrency = (value) => `Rs. ${Number(value || 0).toLocaleString('en-IN')}`;
const labelize = (value) => String(value || '--').replaceAll('_', ' ');

function SectionCard({ title, eyebrow, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200 p-4 ${className}`}>
      <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-400">{eyebrow}</p>
      <h3 className="mt-1 text-sm font-bold text-slate-900">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function EmployeeProfileModal({ profile, open, loading, saving, onClose, onRefresh, onCheckIn, onCheckOut, onSaveAttendance, onSaveSalary, onSaveReview }) {
  const employee = profile?.employee;
  const attendance = profile?.attendance;
  const assignments = profile?.assignments;
  const performance = profile?.performance;
  const salary = profile?.salary;
  const recentActivities = profile?.recentActivities || [];
  const [attendanceForm, setAttendanceForm] = useState({ date: today, status: 'present', remarks: '' });
  const [salaryForm, setSalaryForm] = useState({ amount: '', payPeriod: monthKey, paymentDate: today, status: 'paid', notes: '' });
  const [reviewForm, setReviewForm] = useState({ reviewPeriod: monthKey, rating: 4, strengths: '', improvements: '', feedback: '' });

  useEffect(() => {
    if (!open) return;
    setAttendanceForm({ date: today, status: 'present', remarks: '' });
    setSalaryForm({ amount: employee?.salary || '', payPeriod: monthKey, paymentDate: today, status: 'paid', notes: '' });
    setReviewForm({ reviewPeriod: monthKey, rating: 4, strengths: '', improvements: '', feedback: '' });
  }, [employee?.salary, open]);

  const submitAttendance = async (event) => {
    event.preventDefault();
    await onSaveAttendance?.(attendanceForm);
  };

  const submitSalary = async (event) => {
    event.preventDefault();
    await onSaveSalary?.({
      amount: Number(salaryForm.amount || 0),
      payPeriod: salaryForm.payPeriod,
      paymentDate: salaryForm.paymentDate || null,
      status: salaryForm.status,
      notes: salaryForm.notes.trim(),
    });
  };

  const submitReview = async (event) => {
    event.preventDefault();
    await onSaveReview?.({
      reviewPeriod: reviewForm.reviewPeriod.trim(),
      rating: Number(reviewForm.rating),
      strengths: reviewForm.strengths.trim(),
      improvements: reviewForm.improvements.trim(),
      feedback: reviewForm.feedback.trim(),
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Employee Profile" subtitle={loading ? 'Loading profile...' : employee?.name}>
      {loading || !employee ? (
        <div className="space-y-3 py-4">
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-16 animate-pulse rounded-2xl bg-slate-100" />)}
        </div>
      ) : (
        <div className="space-y-5 text-sm">
          <section className="grid gap-4 md:grid-cols-[1.3fr_.9fr]">
            <div className="rounded-3xl bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_55%,#ecfeff_100%)] p-5">
              <div className="flex items-start gap-4">
                <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-3xl bg-blue-100 text-lg font-black text-blue-700">
                  {employee.profilePhoto ? <img src={employee.profilePhoto} alt={employee.name} className="h-full w-full object-cover" /> : (employee.name?.slice(0, 2) || 'EM').toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-black text-slate-900">{employee.name}</h3>
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${employee.status === 'active' ? 'bg-emerald-50 text-emerald-700' : employee.status === 'inactive' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'}`}>{labelize(employee.status)}</span>
                  </div>
                  <p className="mt-1 text-slate-500">{employee.employeeId} • {employee.department || 'Unassigned department'} • {employee.position || 'No designation'}</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-white/80 p-3">
                      <p className="text-xs uppercase text-slate-400">Contact</p>
                      <p className="mt-1 font-semibold text-slate-900">{employee.email}</p>
                      <p className="text-slate-500">{employee.phone || '--'}</p>
                    </div>
                    <div className="rounded-2xl bg-white/80 p-3">
                      <p className="text-xs uppercase text-slate-400">Employment</p>
                      <p className="mt-1 font-semibold capitalize text-slate-900">{employee.role}</p>
                      <p className="text-slate-500">Joined {formatDate(employee.hireDate)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-400">Quick Actions</p>
                <div className="mt-3 grid gap-2">
                  <button type="button" className="button-secondary w-full" disabled={saving} onClick={onCheckIn}>Check In</button>
                  <button type="button" className="button w-full" disabled={saving} onClick={onCheckOut}>Check Out</button>
                  <button type="button" className="button-secondary w-full" disabled={saving} onClick={onRefresh}>Refresh Profile</button>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-400">Emergency Contact</p>
                <p className="mt-3 font-semibold text-slate-900">{employee.emergencyContact?.name || '--'}</p>
                <p className="text-slate-500">{employee.emergencyContact?.phone || '--'}</p>
                <p className="text-slate-500">{employee.emergencyContact?.relation || '--'}</p>
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SectionCard title="Present Days" eyebrow="Attendance">
              <p className="text-3xl font-black text-slate-900">{attendance?.summary?.present || 0}</p>
            </SectionCard>
            <SectionCard title="Assigned Leads" eyebrow="Assignments">
              <p className="text-3xl font-black text-slate-900">{assignments?.leads?.length || 0}</p>
            </SectionCard>
            <SectionCard title="Average Rating" eyebrow="Performance">
              <p className="text-3xl font-black text-slate-900">{performance?.averageRating || 0}/5</p>
            </SectionCard>
            <SectionCard title="Latest Payout" eyebrow="Salary">
              <p className="text-2xl font-black text-slate-900">{salary?.current ? formatCurrency(salary.current.amount) : '--'}</p>
            </SectionCard>
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <SectionCard title="Personal Details" eyebrow="Overview">
              <div className="grid gap-3 sm:grid-cols-2 text-slate-600">
                <div><span className="font-semibold text-slate-900">Gender:</span> {labelize(employee.gender)}</div>
                <div><span className="font-semibold text-slate-900">DOB:</span> {formatDate(employee.dateOfBirth)}</div>
                <div><span className="font-semibold text-slate-900">Address:</span> {employee.address || '--'}</div>
                <div><span className="font-semibold text-slate-900">Current Salary:</span> {formatCurrency(employee.salary)}</div>
              </div>
            </SectionCard>
            <SectionCard title="Attendance Calendar" eyebrow="Monthly Report">
              <div className="grid gap-2 sm:grid-cols-2">
                {(attendance?.monthlyReport || []).slice(-8).map((item) => (
                  <div key={item._id} className="rounded-2xl bg-slate-50 px-3 py-2">
                    <p className="font-semibold text-slate-800">{formatDate(item.date)}</p>
                    <p className="text-xs capitalize text-slate-500">{labelize(item.status)}</p>
                  </div>
                ))}
                {!attendance?.monthlyReport?.length ? <p className="text-slate-500">No monthly attendance records yet.</p> : null}
              </div>
            </SectionCard>
          </section>

          <section className="grid gap-4 xl:grid-cols-3">
            <SectionCard title="Assignments" eyebrow="Lead • Campaign • Task" className="xl:col-span-2">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="font-semibold text-slate-900">Leads</p>
                  <p className="mt-2 text-slate-500">{assignments?.leads?.length ? assignments.leads.slice(0, 3).map((item) => `${item.name} (${item.status})`).join(', ') : 'No assigned leads.'}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="font-semibold text-slate-900">Campaigns</p>
                  <p className="mt-2 text-slate-500">{assignments?.campaigns?.length ? assignments.campaigns.slice(0, 3).map((item) => `${item.name} (${item.status})`).join(', ') : 'No assigned campaigns.'}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="font-semibold text-slate-900">Tasks</p>
                  <p className="mt-2 text-slate-500">{assignments?.tasks?.length ? assignments.tasks.slice(0, 3).map((item) => `${item.title} (${item.status})`).join(', ') : 'No assigned tasks.'}</p>
                </div>
              </div>
            </SectionCard>
            <SectionCard title="Recent Activities" eyebrow="Timeline">
              <div className="space-y-2">
                {recentActivities.length ? recentActivities.slice(0, 5).map((item, index) => (
                  <div key={`${item.type}-${index}`} className="rounded-2xl bg-slate-50 p-3">
                    <p className="font-semibold text-slate-800">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.meta || '--'} • {formatDate(item.date)}</p>
                  </div>
                )) : <p className="text-slate-500">No recent activities.</p>}
              </div>
            </SectionCard>
          </section>

          <section className="grid gap-4 xl:grid-cols-3">
            <SectionCard title="Attendance" eyebrow="Manual Record">
              <form className="space-y-3" onSubmit={submitAttendance}>
                <input className="field" type="date" value={attendanceForm.date} onChange={(event) => setAttendanceForm((previous) => ({ ...previous, date: event.target.value }))} />
                <select className="field" value={attendanceForm.status} onChange={(event) => setAttendanceForm((previous) => ({ ...previous, status: event.target.value }))}>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="leave">Leave</option>
                  <option value="remote">Remote</option>
                </select>
                <textarea className="field min-h-20" placeholder="Remarks" value={attendanceForm.remarks} onChange={(event) => setAttendanceForm((previous) => ({ ...previous, remarks: event.target.value }))} />
                <button type="submit" className="button w-full" disabled={saving}>Save Attendance</button>
              </form>
            </SectionCard>

            <SectionCard title="Salary Details" eyebrow="Payout">
              <form className="space-y-3" onSubmit={submitSalary}>
                <input className="field" type="number" min="0" placeholder="Amount" value={salaryForm.amount} onChange={(event) => setSalaryForm((previous) => ({ ...previous, amount: event.target.value }))} />
                <input className="field" type="month" value={salaryForm.payPeriod} onChange={(event) => setSalaryForm((previous) => ({ ...previous, payPeriod: event.target.value }))} />
                <input className="field" type="date" value={salaryForm.paymentDate} onChange={(event) => setSalaryForm((previous) => ({ ...previous, paymentDate: event.target.value }))} />
                <select className="field" value={salaryForm.status} onChange={(event) => setSalaryForm((previous) => ({ ...previous, status: event.target.value }))}>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <textarea className="field min-h-20" placeholder="Bonus / incentives / notes" value={salaryForm.notes} onChange={(event) => setSalaryForm((previous) => ({ ...previous, notes: event.target.value }))} />
                <button type="submit" className="button w-full" disabled={saving}>Save Salary</button>
              </form>
            </SectionCard>

            <SectionCard title="Performance Review" eyebrow="KPI">
              <form className="space-y-3" onSubmit={submitReview}>
                <input className="field" placeholder="Review period" value={reviewForm.reviewPeriod} onChange={(event) => setReviewForm((previous) => ({ ...previous, reviewPeriod: event.target.value }))} />
                <input className="field" type="number" min="1" max="5" step="1" placeholder="Rating" value={reviewForm.rating} onChange={(event) => setReviewForm((previous) => ({ ...previous, rating: event.target.value }))} />
                <textarea className="field min-h-20" placeholder="Strengths" value={reviewForm.strengths} onChange={(event) => setReviewForm((previous) => ({ ...previous, strengths: event.target.value }))} />
                <textarea className="field min-h-20" placeholder="Improvements" value={reviewForm.improvements} onChange={(event) => setReviewForm((previous) => ({ ...previous, improvements: event.target.value }))} />
                <textarea className="field min-h-20" placeholder="Feedback" value={reviewForm.feedback} onChange={(event) => setReviewForm((previous) => ({ ...previous, feedback: event.target.value }))} />
                <button type="submit" className="button w-full" disabled={saving}>Save Review</button>
              </form>
            </SectionCard>
          </section>
        </div>
      )}
    </Modal>
  );
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState({ totalEmployees: 0, activeEmployees: 0, inactiveEmployees: 0, departments: 0 });
  const [filters, setFilters] = useState({ departments: [] });
  const [pagination, setPagination] = useState(defaultPagination);
  const [query, setQuery] = useState({ search: '', status: '', department: '', role: '', sortBy: 'createdAt', sortOrder: 'desc', page: 1, limit: 10 });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileEmployeeId, setProfileEmployeeId] = useState('');
  const [profile, setProfile] = useState(null);

  const loadEmployees = async (nextQuery = query) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/employees', { params: nextQuery });
      setEmployees(data?.data?.employees || []);
      setStats(data?.data?.stats || {});
      setFilters(data?.data?.filters || { departments: [] });
      setPagination(data?.data?.pagination || defaultPagination);
    } catch (requestError) {
      setError(apiError(requestError));
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployeeProfile = async (employeeId) => {
    setProfileLoading(true);
    try {
      const { data } = await api.get(`/employees/${employeeId}/profile`);
      setProfile(data?.data || null);
    } catch (requestError) {
      toast(apiError(requestError), 'error');
      setProfileOpen(false);
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees(query);
  }, [query.page, query.search, query.status, query.department, query.role, query.sortBy, query.sortOrder, query.limit]);

  const handleSearch = (event) => {
    event.preventDefault();
    setQuery((previous) => ({ ...previous, search: searchInput.trim(), page: 1 }));
  };

  const handleSort = (field) => {
    setQuery((previous) => ({
      ...previous,
      sortBy: field,
      sortOrder: previous.sortBy === field && previous.sortOrder === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const saveEmployee = async (payload) => {
    setSaving(true);
    try {
      if (editingEmployee) {
        await api.put(`/employees/${editingEmployee._id}`, payload);
        toast('Employee updated successfully.');
      } else {
        await api.post('/employees', payload);
        toast('Employee created successfully.');
      }
      setFormOpen(false);
      setEditingEmployee(null);
      await loadEmployees({ ...query, page: editingEmployee ? query.page : 1 });
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openProfile = async (employee) => {
    setProfileEmployeeId(employee._id);
    setProfileOpen(true);
    await loadEmployeeProfile(employee._id);
  };

  const mutateProfile = async (request) => {
    if (!profileEmployeeId) return;
    setSaving(true);
    try {
      await request();
      await Promise.all([loadEmployeeProfile(profileEmployeeId), loadEmployees(query)]);
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (employee) => {
    setSaving(true);
    try {
      await api.patch(`/employees/${employee._id}/status`, { isActive: !employee.isActive });
      toast(!employee.isActive ? 'Employee activated successfully.' : 'Employee deactivated successfully.');
      await loadEmployees(query);
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteEmployee = async () => {
    if (!employeeToDelete) return;
    setSaving(true);
    try {
      await api.delete(`/employees/${employeeToDelete._id}`);
      toast('Employee deleted successfully.');
      setEmployeeToDelete(null);
      const nextPage = employees.length === 1 && query.page > 1 ? query.page - 1 : query.page;
      setQuery((previous) => ({ ...previous, page: nextPage }));
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const summaryCards = useMemo(() => statCards.map((card) => ({ ...card, value: stats?.[card.key] || 0 })), [stats]);

  return (
    <>
      <PageHeader
        title="Employee Management"
        description="Run workforce operations with a complete CRM workspace for profiles, attendance, salary, performance, and assignments."
        actions={<button type="button" onClick={() => { setEditingEmployee(null); setFormOpen(true); }} className="button">+ Add Employee</button>}
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(({ key, label, icon: Icon, accent, value }) => (
          <div key={key} className="metric-card">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">{label}</p>
              <h3 className="mt-3 text-3xl font-black text-slate-900">{value}</h3>
            </div>
            <div className={`metric-icon ${accent}`}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      <section className="card mb-6 overflow-hidden">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow">Directory Controls</p>
            <h2 className="mt-1 text-lg font-bold">Search, filter, sort, and review your team</h2>
          </div>
          <form onSubmit={handleSearch} className="flex flex-col gap-3 lg:flex-row">
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="field w-full pl-9 lg:w-72" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name, email, ID..." />
            </div>
            <select className="field lg:w-44" value={query.status} onChange={(event) => setQuery((previous) => ({ ...previous, status: event.target.value, page: 1 }))}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="on_leave">On leave</option>
            </select>
            <select className="field lg:w-52" value={query.department} onChange={(event) => setQuery((previous) => ({ ...previous, department: event.target.value, page: 1 }))}>
              <option value="">All departments</option>
              {(filters.departments || []).map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select className="field lg:w-44" value={query.role} onChange={(event) => setQuery((previous) => ({ ...previous, role: event.target.value, page: 1 }))}>
              {roleOptions.map((item) => <option key={item || 'all'} value={item}>{item ? `${item[0].toUpperCase()}${item.slice(1)}` : 'All roles'}</option>)}
            </select>
            <select className="field lg:w-32" value={query.limit} onChange={(event) => setQuery((previous) => ({ ...previous, limit: Number(event.target.value), page: 1 }))}>
              {[10, 20, 50].map((item) => <option key={item} value={item}>{item}/page</option>)}
            </select>
            <button type="submit" className="button">Search</button>
          </form>
        </div>

        {error ? <div className="alert flex items-center justify-between gap-3"><span>{error}</span><button type="button" onClick={() => loadEmployees(query)} className="font-bold underline">Retry</button></div> : null}

        <EmployeeTable
          employees={employees}
          loading={loading}
          sortBy={query.sortBy}
          sortOrder={query.sortOrder}
          onSort={handleSort}
          onView={openProfile}
          onEdit={(employee) => { setEditingEmployee(employee); setFormOpen(true); }}
          onDelete={setEmployeeToDelete}
          onToggleStatus={toggleStatus}
        />

        {!loading ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
            <p>{pagination.total} employee{pagination.total === 1 ? '' : 's'} found</p>
            <div className="flex items-center gap-3">
              <button type="button" className="button-secondary !px-3 !py-2" disabled={!pagination.hasPrevPage} onClick={() => setQuery((previous) => ({ ...previous, page: previous.page - 1 }))}>Previous</button>
              <span>Page {pagination.page} of {pagination.totalPages}</span>
              <button type="button" className="button-secondary !px-3 !py-2" disabled={!pagination.hasNextPage} onClick={() => setQuery((previous) => ({ ...previous, page: previous.page + 1 }))}>Next</button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="metric-icon metric-blue"><BriefcaseBusiness size={18} /></div>
            <div>
              <p className="eyebrow">Lead Assignment</p>
              <p className="text-sm text-slate-500">Lead forms load only active employees for assignment.</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="metric-icon metric-sky"><Sparkles size={18} /></div>
            <div>
              <p className="eyebrow">Campaign Assignment</p>
              <p className="text-sm text-slate-500">Campaign owners now come from the same active employee directory.</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="metric-icon metric-indigo"><CalendarClock size={18} /></div>
            <div>
              <p className="eyebrow">Attendance</p>
              <p className="text-sm text-slate-500">Check-in, check-out, manual records, and monthly history stay on profile.</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="metric-icon metric-emerald"><TrendingUp size={18} /></div>
            <div>
              <p className="eyebrow">Salary & Performance</p>
              <p className="text-sm text-slate-500">Save payouts, bonuses, incentives, and KPI reviews without leaving the employee view.</p>
            </div>
          </div>
        </div>
      </section>

      <EmployeeForm open={formOpen} employee={editingEmployee} saving={saving} onClose={() => !saving && setFormOpen(false)} onSave={saveEmployee} />
      <ConfirmDialog open={Boolean(employeeToDelete)} title="Delete employee?" message={`This will permanently delete ${employeeToDelete?.name || 'this employee'} and clear their lead, campaign, and task assignments.`} confirmLabel="Delete employee" loading={saving} onCancel={() => !saving && setEmployeeToDelete(null)} onConfirm={deleteEmployee} />
      <EmployeeProfileModal
        open={profileOpen}
        loading={profileLoading}
        saving={saving}
        profile={profile}
        onClose={() => { setProfileOpen(false); setProfile(null); setProfileEmployeeId(''); }}
        onRefresh={() => loadEmployeeProfile(profileEmployeeId)}
        onCheckIn={() => mutateProfile(async () => { await api.post(`/employees/${profileEmployeeId}/attendance/check-in`); toast('Checked in successfully.'); })}
        onCheckOut={() => mutateProfile(async () => { await api.post(`/employees/${profileEmployeeId}/attendance/check-out`); toast('Checked out successfully.'); })}
        onSaveAttendance={(payload) => mutateProfile(async () => { await api.post(`/employees/${profileEmployeeId}/attendance`, payload); toast('Attendance saved successfully.'); })}
        onSaveSalary={(payload) => mutateProfile(async () => { await api.post(`/employees/${profileEmployeeId}/salaries`, payload); toast('Salary record saved successfully.'); })}
        onSaveReview={(payload) => mutateProfile(async () => { await api.post(`/employees/${profileEmployeeId}/performance-reviews`, payload); toast('Performance review saved successfully.'); })}
      />
    </>
  );
}
