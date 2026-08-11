import { useEffect, useState } from 'react';
import { Clock3, DollarSign, Target, UserRound } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { toast } from '../components/ui/Toast';
import api, { apiError } from '../lib/api';

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '--' : date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
};

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [fallbackProfile, setFallbackProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/employees/me/profile');
      setProfile(data?.data || null);
      setFallbackProfile(null);
    } catch (requestError) {
      try {
        const { data } = await api.get('/account/profile');
        setFallbackProfile(data?.data?.user || null);
        setProfile(null);
      } catch (fallbackError) {
        setError(apiError(fallbackError));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleAttendanceAction = async (action) => {
    if (!profile?.employee?._id) return;
    setSaving(true);
    try {
      await api.post(`/employees/${profile.employee._id}/attendance/${action}`);
      toast(action === 'check-in' ? 'Checked in successfully.' : 'Checked out successfully.');
      await loadProfile();
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-slate-500">Loading profile...</div>;
  }

  if (error) {
    return <><PageHeader title="Profile" description="Manage your account and employee record." /><div className="alert">{error}</div></>;
  }

  if (!profile && fallbackProfile) {
    return (
      <>
        <PageHeader title="Profile" description="Manage your account details." />
        <div className="card max-w-2xl">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-100 text-blue-700"><UserRound size={24} /></div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{fallbackProfile.name}</h2>
              <p className="text-sm text-slate-500">{fallbackProfile.email}</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  const employee = profile?.employee;
  const attendance = profile?.attendance;
  const performance = profile?.performance;
  const salary = profile?.salary;
  const assignments = profile?.assignments;

  return (
    <>
      <PageHeader
        title="My Employee Profile"
        description="Review your personal details, attendance, assignments, salary, and performance from one place."
        actions={
          <div className="flex gap-2">
            <button type="button" className="button-secondary" onClick={() => handleAttendanceAction('check-in')} disabled={saving}>Check In</button>
            <button type="button" className="button" onClick={() => handleAttendanceAction('check-out')} disabled={saving}>Check Out</button>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Present Days</p><h3 className="mt-3 text-3xl font-black text-slate-900">{attendance?.summary?.present || 0}</h3></div><div className="metric-icon metric-blue"><Clock3 size={20} /></div></div>
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Assigned Leads</p><h3 className="mt-3 text-3xl font-black text-slate-900">{assignments?.leads?.length || 0}</h3></div><div className="metric-icon metric-sky"><Target size={20} /></div></div>
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Average Rating</p><h3 className="mt-3 text-3xl font-black text-slate-900">{performance?.averageRating || 0}/5</h3></div><div className="metric-icon metric-indigo"><UserRound size={20} /></div></div>
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Current Salary</p><h3 className="mt-3 text-3xl font-black text-slate-900">Rs. {Number(employee?.salary || 0).toLocaleString('en-IN')}</h3></div><div className="metric-icon metric-emerald"><DollarSign size={20} /></div></div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <p className="eyebrow">Personal Details</p>
          <h2 className="mt-1 text-lg font-bold">Your profile</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm text-slate-600">
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-400">Employee ID</p><p className="mt-1 font-semibold text-slate-900">{employee?.employeeId}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-400">Role</p><p className="mt-1 font-semibold capitalize text-slate-900">{employee?.role}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-400">Department</p><p className="mt-1 font-semibold text-slate-900">{employee?.department || '--'}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-400">Joining Date</p><p className="mt-1 font-semibold text-slate-900">{formatDate(employee?.hireDate)}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-400">Email</p><p className="mt-1 font-semibold text-slate-900">{employee?.email}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-400">Phone</p><p className="mt-1 font-semibold text-slate-900">{employee?.phone || '--'}</p></div>
          </div>
        </section>

        <section className="card">
          <p className="eyebrow">Attendance Summary</p>
          <h2 className="mt-1 text-lg font-bold">This month</h2>
          <div className="mt-4 space-y-3">
            {Object.entries(attendance?.summary || {}).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                <span className="capitalize text-slate-500">{key}</span>
                <span className="font-bold text-slate-900">{value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card">
          <p className="eyebrow">Assignments</p>
          <h2 className="mt-1 text-lg font-bold">Leads, campaigns, and tasks</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold text-slate-900">Assigned Leads</p><p className="mt-2 text-slate-500">{assignments?.leads?.length ? assignments.leads.slice(0, 3).map((item) => `${item.name} (${item.status})`).join(', ') : 'No assigned leads yet.'}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold text-slate-900">Assigned Campaigns</p><p className="mt-2 text-slate-500">{assignments?.campaigns?.length ? assignments.campaigns.slice(0, 3).map((item) => `${item.name} (${item.status})`).join(', ') : 'No assigned campaigns yet.'}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold text-slate-900">Assigned Tasks</p><p className="mt-2 text-slate-500">{assignments?.tasks?.length ? assignments.tasks.slice(0, 3).map((item) => `${item.title} (${item.status})`).join(', ') : 'No assigned tasks yet.'}</p></div>
          </div>
        </section>

        <section className="card">
          <p className="eyebrow">Compensation & Performance</p>
          <h2 className="mt-1 text-lg font-bold">Salary, reviews, and productivity</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold text-slate-900">Salary History</p><p className="mt-2 text-slate-500">{salary?.history?.length ? `${salary.history.length} payment record(s), latest ${salary.current?.payPeriod || '--'}` : 'No salary history yet.'}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold text-slate-900">Monthly KPI</p><p className="mt-2 text-slate-500">{performance?.monthlyKpi?.productivity || 0}% productivity, {performance?.monthlyKpi?.closedDeals || 0} closed deals.</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold text-slate-900">Latest Review</p><p className="mt-2 text-slate-500">{performance?.latestReview ? `${performance.latestReview.reviewPeriod} • ${performance.latestReview.rating}/5` : 'No performance reviews yet.'}</p></div>
          </div>
        </section>
      </div>
    </>
  );
}
