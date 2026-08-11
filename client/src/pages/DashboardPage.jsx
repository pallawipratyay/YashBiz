import { useEffect, useState } from 'react';
import { CircleDollarSign, Megaphone, Target, Users, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  NotificationsPanel,
  RecentActivitiesPanel,
  RecentCampaignsPanel,
  RecentLeads,
  TodayFollowUpsPanel,
  TopEmployeePanel,
  UpcomingTasksPanel,
} from '../components/dashboard/ActivityPanels';
import DashboardStatCard from '../components/dashboard/DashboardStatCard';
import RecentCustomersTable from '../components/dashboard/RecentCustomersTable';
import RevenueChart, { CustomerGrowthChart, LeadConversionChart } from '../components/dashboard/RevenueChart';
import api, { apiError } from '../lib/api';

const currency = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

function DashboardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-7 h-20 w-80 rounded-2xl bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-36 rounded-2xl bg-slate-200" />)}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="h-80 rounded-2xl bg-slate-200 xl:col-span-2" />
        <div className="h-80 rounded-2xl bg-slate-200" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="h-72 rounded-2xl bg-slate-200" />
        <div className="h-72 rounded-2xl bg-slate-200" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="h-80 rounded-2xl bg-slate-200 xl:col-span-2" />
        <div className="h-80 rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/dashboard');
      setDashboard(data.data);
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
        <h1 className="font-bold">Dashboard unavailable</h1>
        <p className="mt-1 text-sm">{error}</p>
        <button onClick={loadDashboard} className="mt-4 rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white">Try again</button>
      </section>
    );
  }

const totals = dashboard?.totals || {};
  const metrics = [
    { label: 'Total Revenue', value: currency(totals.totalRevenue), icon: CircleDollarSign, iconClassName: 'bg-blue-50 text-blue-700' },
    { label: 'Total Customers', value: totals.totalCustomers || 0, icon: Users, iconClassName: 'bg-sky-50 text-sky-700' },
    { label: 'Total Leads', value: totals.totalLeads || 0, icon: Target, iconClassName: 'bg-indigo-50 text-indigo-700' },
    { label: 'Total Employees', value: totals.totalEmployees || 0, icon: UserRound, iconClassName: 'bg-violet-50 text-violet-700' },
    { label: 'Total Campaigns', value: totals.totalCampaigns || 0, icon: Megaphone, iconClassName: 'bg-cyan-50 text-cyan-700' },
  ];
  const employeeBreakdown = [
    { label: 'Active Employees', value: totals.activeEmployees || 0, iconClassName: 'bg-emerald-50 text-emerald-700' },
    { label: 'Inactive Employees', value: totals.inactiveEmployees || 0, iconClassName: 'bg-slate-100 text-slate-600' },
  ];

  return (
    <>
      <section className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">CRM dashboard</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Business overview</h1>
          <p className="mt-2 text-sm text-slate-500">Here is a clear view of your marketing performance today.</p>
        </div>
        <Link to="/customers" className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800">+ Add customer</Link>
      </section>

<section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => <DashboardStatCard key={metric.label} {...metric} />)}
      </section>

      <section className="mt-4 grid gap-4 sm:grid-cols-2">
        {employeeBreakdown.map((item) => (
          <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <span className={`grid h-10 w-10 place-items-center rounded-xl text-sm font-black ${item.iconClassName}`}>{item.value}</span>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{item.label}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <RevenueChart revenue={dashboard?.monthlyRevenue} />
        <RecentLeads leads={dashboard?.recentLeads} />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-2">
        <CustomerGrowthChart data={dashboard?.customerGrowth} />
        <LeadConversionChart data={dashboard?.leadConversion} />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <RecentCustomersTable customers={dashboard?.recentCustomers} />
        <NotificationsPanel notifications={dashboard?.recentNotifications} />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <RecentActivitiesPanel activities={dashboard?.recentActivities} />
        <RecentCampaignsPanel campaigns={dashboard?.recentCampaigns} />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <TopEmployeePanel employee={dashboard?.topEmployee} />
        <UpcomingTasksPanel tasks={dashboard?.upcomingTasks} />
        <TodayFollowUpsPanel tasks={dashboard?.todayFollowUps} />
      </section>
    </>
  );
}
