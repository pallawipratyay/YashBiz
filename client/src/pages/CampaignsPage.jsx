import { useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, Tooltip } from 'chart.js';
import { Eye, Pencil, Trash2, TrendingUp } from 'lucide-react';
import api, { apiError } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Modal from '../components/ui/Modal';
import { toast } from '../components/ui/Toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend, Filler);

const channelOptions = ['', 'email', 'sms', 'whatsapp', 'social', 'phone', 'website'];
const statusOptions = ['', 'draft', 'active', 'paused', 'completed'];

const channelLabels = {
  email: 'Email',
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  social: 'Social Media',
  phone: 'Phone',
  website: 'Website',
};
const statusLabels = {
  draft: 'Draft',
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
};

const currency = (value = 0) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const percent = (value = 0) => `${Number(value || 0).toFixed(1)}%`;

const initialForm = {
  name: '',
  description: '',
  channel: '',
  status: '',
  budget: '',
  spent: 0,
  performance: 0,
  reach: 0,
  leadsGenerated: 0,
  conversionRate: 0,
  assignedEmployee: '',
  startDate: '',
  endDate: '',
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
  const [analytics, setAnalytics] = useState({
    totalBudget: 0,
    totalSpent: 0,
    totalReach: 0,
    totalLeads: 0,
    averagePerformance: 0,
    budgetBurnRate: 0,
    statusBreakdown: [],
    channelBreakdown: [],
    monthlyPerformance: [],
  });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [channel, setChannel] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [viewingCampaign, setViewingCampaign] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCampaigns = async (page = pagination.page) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/campaigns', {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
          channel: channel || undefined,
        },
      });
      setCampaigns(data.data.campaigns);
      setPagination(data.data.pagination);
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  const loadAnalytics = async () => {
    try {
      const { data } = await api.get('/campaigns/analytics');
      setAnalytics(data.data.analytics);
    } catch (requestError) {
      setError(apiError(requestError));
    }
  };

  useEffect(() => {
    const refreshCampaignDashboard = async () => {
      await Promise.allSettled([loadCampaigns(1), loadAnalytics()]);
    };

    refreshCampaignDashboard();
  }, [search, status, channel]);

  const handleSearch = (event) => {
    event.preventDefault();
    setSearch(searchInput.trim());
  };

  const openCreate = () => {
    setEditingCampaign(null);
    setFormOpen(true);
  };

  const openEdit = (campaign) => {
    setEditingCampaign(campaign);
    setFormOpen(true);
  };

  const openView = (campaign) => {
    setViewingCampaign(campaign);
  };

  const exportCsv = () => {
    const rows = campaigns.map((campaign) => ({
      name: campaign.name,
      channel: campaign.channel,
      status: campaign.status,
      budget: campaign.budget,
      spent: campaign.spent,
      performance: campaign.performance,
      reach: campaign.reach,
      leadsGenerated: campaign.leadsGenerated,
      conversionRate: campaign.conversionRate,
      createdAt: campaign.createdAt,
    }));

    const lines = [
      ['Name', 'Channel', 'Status', 'Budget', 'Spent', 'Performance', 'Reach', 'Leads Generated', 'Conversion Rate', 'Created At'],
      ...rows.map((row) => [
        row.name,
        row.channel,
        row.status,
        row.budget,
        row.spent,
        row.performance,
        row.reach,
        row.leadsGenerated,
        row.conversionRate,
        new Date(row.createdAt).toISOString(),
      ]),
    ].map((csvRow) => csvRow.map((entry) => `"${String(entry ?? '').replace(/"/g, '""')}"`).join(','));

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'campaigns-export.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    toast('Campaign export downloaded.');
  };

  const saveCampaign = async (payload) => {
    setSaving(true);
    try {
      if (editingCampaign) await api.put(`/campaigns/${editingCampaign._id}`, payload);
      else await api.post('/campaigns', payload);
      toast(editingCampaign ? 'Campaign updated successfully.' : 'Campaign created successfully.');
      setFormOpen(false);
      await loadCampaigns(editingCampaign ? pagination.page : 1);
      await loadAnalytics();
      return null;
    } catch (requestError) {
      const fieldErrors = requestError?.response?.data?.errors;
      if (fieldErrors && typeof fieldErrors === 'object') {
        return fieldErrors;
      }
      toast(apiError(requestError), 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const deleteCampaign = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/campaigns/${deleteTarget._id}`);
      toast('Campaign deleted successfully.');
      setDeleteTarget(null);
      const page = campaigns.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      await loadCampaigns(page);
      await loadAnalytics();
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const sortedCampaigns = useMemo(() => {
    const rows = [...campaigns];
    rows.sort((left, right) => {
      const getValue = (row, field) => {
        if (field === 'createdAt') return new Date(row.createdAt).getTime();
        return Number(row[field] ?? 0);
      };

      const leftValue = getValue(left, sortBy);
      const rightValue = getValue(right, sortBy);
      const comparison = leftValue > rightValue ? 1 : leftValue < rightValue ? -1 : 0;
      return sortDir === 'asc' ? comparison : -comparison;
    });
    return rows;
  }, [campaigns, sortBy, sortDir]);

  const toggleSort = (field) => {
    if (sortBy === field) setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(field);
      setSortDir(field === 'name' ? 'asc' : 'desc');
    }
  };

  const statusChartData = useMemo(() => ({
    labels: analytics.statusBreakdown.map((item) => item._id),
    datasets: [{
      label: 'Campaigns',
      data: analytics.statusBreakdown.map((item) => item.count),
      backgroundColor: ['#3b82f6', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444'],
      borderRadius: 10,
    }],
  }), [analytics.statusBreakdown]);

  const channelChartData = useMemo(() => ({
    labels: analytics.channelBreakdown.map((item) => item._id),
    datasets: [{
      label: 'Channels',
      data: analytics.channelBreakdown.map((item) => item.count),
      backgroundColor: ['#1d4ed8', '#0284c7', '#8b5cf6', '#475569'],
      hoverOffset: 6,
    }],
  }), [analytics.channelBreakdown]);

  const spendChartData = useMemo(() => ({
    labels: analytics.monthlyPerformance.map((item) => item.label),
    datasets: [
      {
        label: 'Budget',
        data: analytics.monthlyPerformance.map((item) => item.budget),
        backgroundColor: '#60a5fa',
        borderRadius: 8,
      },
      {
        label: 'Spent',
        data: analytics.monthlyPerformance.map((item) => item.spent),
        backgroundColor: '#0ea5e9',
        borderRadius: 8,
      },
    ],
  }), [analytics.monthlyPerformance]);

  return (
    <>
      <PageHeader
        title="Campaign Management"
        description="Create, update, and monitor marketing campaigns with budget and performance analytics."
        actions={<div className="flex flex-wrap gap-2"><button onClick={exportCsv} className="button-secondary">Export CSV</button><button onClick={openCreate} className="button">+ New Campaign</button></div>}
      />

      {error && (
        <div className="alert flex items-center justify-between gap-3">
          <span>{error}</span>
          <button onClick={() => { loadCampaigns(1); loadAnalytics(); }} className="font-bold underline">Retry</button>
        </div>
      )}

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Budget</p><h3 className="mt-3 text-2xl font-bold">{currency(analytics.totalBudget)}</h3></div><div className="metric-icon metric-blue"><TrendingUp size={20} /></div></div>
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Spent</p><h3 className="mt-3 text-2xl font-bold">{currency(analytics.totalSpent)}</h3></div><div className="metric-icon metric-sky"><TrendingUp size={20} /></div></div>
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Reach</p><h3 className="mt-3 text-2xl font-bold">{analytics.totalReach.toLocaleString('en-IN')}</h3></div><div className="metric-icon metric-indigo"><TrendingUp size={20} /></div></div>
        <div className="metric-card"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Performance</p><h3 className="mt-3 text-2xl font-bold">{percent(analytics.averagePerformance)}</h3></div><div className="metric-icon metric-emerald"><TrendingUp size={20} /></div></div>
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="eyebrow">Budget burn</p>
              <h2 className="mt-1 text-lg font-bold">Spend vs budget</h2>
            </div>
            <span className="rounded-full bg-sky-50 px-3 py-1 text-sm font-bold text-sky-700">{percent(analytics.budgetBurnRate)} burn rate</span>
          </div>
          <div className="h-72">
            <Bar data={spendChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: true } } }} />
          </div>
        </section>

        <section className="card">
          <p className="eyebrow">Channels</p>
          <h2 className="mt-1 text-lg font-bold">Distribution</h2>
          <div className="mt-4 h-72">
            <Doughnut data={channelChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
          </div>
        </section>
      </div>

      <section className="card mb-6">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
<div>
            <p className="eyebrow">Campaign snapshot</p>
            <h2 className="mt-1 text-lg font-bold">Status overview</h2>
          </div>
          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
            <input className="field sm:w-72" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search campaigns" />
            <select className="field sm:w-44" value={status} onChange={(event) => setStatus(event.target.value)}>
              {statusOptions.map((value) => <option key={value} value={value}>{value ? statusLabels[value] || value : 'All statuses'}</option>)}
            </select>
            <select className="field sm:w-44" value={channel} onChange={(event) => setChannel(event.target.value)}>
              {channelOptions.map((value) => <option key={value} value={value}>{value ? channelLabels[value] || value : 'All channels'}</option>)}
            </select>
            <button type="submit" className="button">Search</button>
          </form>
        </div>

        <div className="mb-5 h-64">
          <Bar data={statusChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }} />
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold"><button type="button" onClick={() => toggleSort('name')} className="flex items-center gap-1 font-semibold">Campaign {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button></th>
                  <th className="px-5 py-3 font-semibold">Channel</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold"><button type="button" onClick={() => toggleSort('budget')} className="flex items-center gap-1 font-semibold">Budget {sortBy === 'budget' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button></th>
                  <th className="px-5 py-3 font-semibold"><button type="button" onClick={() => toggleSort('spent')} className="flex items-center gap-1 font-semibold">Spent {sortBy === 'spent' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button></th>
                  <th className="px-5 py-3 font-semibold"><button type="button" onClick={() => toggleSort('performance')} className="flex items-center gap-1 font-semibold">Performance {sortBy === 'performance' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button></th>
                  <th className="px-5 py-3 font-semibold"><button type="button" onClick={() => toggleSort('reach')} className="flex items-center gap-1 font-semibold">Reach {sortBy === 'reach' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button></th>
                  <th className="px-5 py-3 font-semibold"><button type="button" onClick={() => toggleSort('leadsGenerated')} className="flex items-center gap-1 font-semibold">Leads {sortBy === 'leadsGenerated' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</button></th>
                  <th className="px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  Array.from({ length: 5 }, (_, index) => (
                    <tr key={`skeleton-${index}`} className="animate-pulse">
                      <td className="px-5 py-4"><div className="h-4 w-28 rounded bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-4 w-20 rounded bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-6 w-20 rounded-full bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-4 w-24 rounded bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-4 w-24 rounded bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-4 w-24 rounded bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-4 w-16 rounded bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-4 w-14 rounded bg-slate-200" /></td>
                      <td className="px-5 py-4"><div className="h-8 w-24 rounded-lg bg-slate-200" /></td>
                    </tr>
                  ))
                ) : sortedCampaigns.length ? sortedCampaigns.map((campaign) => (
                  <tr key={campaign._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div>
                        <p className="font-semibold text-slate-800">{campaign.name}</p>
                        <p className="text-xs text-slate-400">{new Date(campaign.createdAt).toLocaleDateString()}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3 capitalize">{campaign.channel}</td>
                    <td className="px-5 py-3"><span className="badge">{campaign.status}</span></td>
                    <td className="px-5 py-3">{currency(campaign.budget)}</td>
                    <td className="px-5 py-3">{currency(campaign.spent)}</td>
                    <td className="px-5 py-3">{percent(campaign.performance)}</td>
                    <td className="px-5 py-3">{campaign.reach?.toLocaleString('en-IN') || 0}</td>
                    <td className="px-5 py-3">{campaign.leadsGenerated || 0}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openView(campaign)} className="rounded-lg bg-slate-100 p-2 text-slate-700 hover:bg-slate-200" aria-label={`View ${campaign.name}`}><Eye size={16} /></button>
                        <button onClick={() => openEdit(campaign)} className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100" aria-label={`Edit ${campaign.name}`}><Pencil size={16} /></button>
                        <button onClick={() => setDeleteTarget(campaign)} className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100" aria-label={`Delete ${campaign.name}`}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                )) : <tr><td colSpan="9" className="px-5 py-8 text-center text-slate-500">No campaigns found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {!loading && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
            <p>{pagination.total} campaign{pagination.total === 1 ? '' : 's'} found</p>
            <div className="flex items-center gap-3">
              <button className="button-secondary !px-3 !py-2" disabled={!pagination.hasPrevPage} onClick={() => loadCampaigns(pagination.page - 1)}>Previous</button>
              <span>Page {pagination.page} of {pagination.totalPages}</span>
              <button className="button-secondary !px-3 !py-2" disabled={!pagination.hasNextPage} onClick={() => loadCampaigns(pagination.page + 1)}>Next</button>
            </div>
          </div>
        )}
      </section>

      <CampaignForm open={formOpen} campaign={editingCampaign} saving={saving} onClose={() => !saving && setFormOpen(false)} onSave={saveCampaign} />
      <CampaignDetailModal campaign={viewingCampaign} onClose={() => setViewingCampaign(null)} />
      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete campaign?" message={`This will permanently delete ${deleteTarget?.name || 'this campaign'}.`} onConfirm={deleteCampaign} onCancel={() => !saving && setDeleteTarget(null)} loading={saving} />
    </>
  );
}

function CampaignDetailModal({ campaign, onClose }) {
  if (!campaign) return null;

  return (
    <Modal
      open={Boolean(campaign)}
      onClose={onClose}
      title="Campaign Details"
      subtitle={campaign.name}
      footer={<button type="button" className="button-secondary" onClick={onClose}>Close</button>}
    >
      <div className="space-y-3 text-sm text-slate-700">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Channel</p><p className="mt-1 font-semibold capitalize">{campaign.channel}</p></div>
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Status</p><p className="mt-1 font-semibold capitalize">{campaign.status}</p></div>
        </div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Assigned Employee</p><p className="mt-1 font-semibold">{campaign.assignedEmployee?.name || 'Unassigned'}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Description</p><p className="mt-1">{campaign.description || 'No description provided.'}</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Budget</p><p className="mt-1 font-semibold">{currency(campaign.budget)}</p></div>
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Spent</p><p className="mt-1 font-semibold">{currency(campaign.spent)}</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Performance</p><p className="mt-1 font-semibold">{percent(campaign.performance)}</p></div>
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Conversion rate</p><p className="mt-1 font-semibold">{percent(campaign.conversionRate)}</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Reach</p><p className="mt-1 font-semibold">{campaign.reach?.toLocaleString('en-IN') || 0}</p></div>
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Leads generated</p><p className="mt-1 font-semibold">{campaign.leadsGenerated || 0}</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Start date</p><p className="mt-1 font-semibold">{campaign.startDate ? new Date(campaign.startDate).toLocaleDateString() : '—'}</p></div>
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">End date</p><p className="mt-1 font-semibold">{campaign.endDate ? new Date(campaign.endDate).toLocaleDateString() : '—'}</p></div>
        </div>
      </div>
    </Modal>
  );
}

const CAMPAIGN_NAME_REGEX = /^[A-Za-z0-9 _-]{3,100}$/;

const validateCampaignField = (name, value, allValues = {}) => {
  const trimmed = typeof value === 'string' ? value.trim() : value;

  switch (name) {
    case 'name': {
      if (!trimmed) return 'Name is required.';
      if (trimmed.length < 3 || trimmed.length > 100) return 'Name must be between 3 and 100 characters.';
      if (!CAMPAIGN_NAME_REGEX.test(trimmed)) return 'Name can only contain letters, numbers, spaces, hyphens, and underscores.';
      return '';
    }
    case 'description': {
      if (!trimmed) return 'Description is required.';
      if (trimmed.length < 10 || trimmed.length > 500) return 'Description must be between 10 and 500 characters.';
      return '';
    }
    case 'channel': {
      if (!trimmed) return 'Channel is required.';
      if (!channelOptions.slice(1).includes(trimmed)) return 'Channel is required.';
      return '';
    }
    case 'status': {
      if (!trimmed) return 'Status is required.';
      if (!statusOptions.slice(1).includes(trimmed)) return 'Status is required.';
      return '';
    }
    case 'budget': {
      if (trimmed === '' || trimmed === null || trimmed === undefined) return 'Budget is required.';
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num <= 0 || num > 100000000) return 'Budget must be a numeric value greater than 0 and up to 100000000.';
      return '';
    }
    case 'spent': {
      if (trimmed === '' || trimmed === null || trimmed === undefined) return '';
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 0) return 'Spent cannot be negative.';
      const budget = Number(allValues.budget);
      if (Number.isFinite(budget) && num > budget) return 'Spent cannot exceed Budget.';
      return '';
    }
    case 'performance': {
      if (trimmed === '' || trimmed === null || trimmed === undefined) return '';
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 0 || num > 100) return 'Performance must be a number between 0 and 100.';
      return '';
    }
    case 'conversionRate': {
      if (trimmed === '' || trimmed === null || trimmed === undefined) return '';
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 0 || num > 100) return 'Conversion rate must be a number between 0 and 100.';
      return '';
    }
    case 'reach': {
      if (trimmed === '' || trimmed === null || trimmed === undefined) return '';
      const num = Number(trimmed);
      if (!Number.isInteger(num) || num < 0) return 'Reach must be a non-negative integer.';
      return '';
    }
    case 'leadsGenerated': {
      if (trimmed === '' || trimmed === null || trimmed === undefined) return '';
      const num = Number(trimmed);
      if (!Number.isInteger(num) || num < 0) return 'Leads generated must be a non-negative integer.';
      const reach = Number(allValues.reach);
      if (Number.isFinite(reach) && num > reach) return 'Leads generated cannot exceed Reach.';
      return '';
    }
    case 'startDate': {
      if (!trimmed) return 'Start date is required.';
      if (Number.isNaN(new Date(trimmed).getTime())) return 'Start date must be a valid date.';
      const end = allValues.endDate;
      if (end && new Date(trimmed) > new Date(end)) return 'Start date cannot be after End date.';
      return '';
    }
    case 'endDate': {
      if (!trimmed) return 'End date is required.';
      if (Number.isNaN(new Date(trimmed).getTime())) return 'End date must be a valid date.';
      const start = allValues.startDate;
      if (start && new Date(trimmed) < new Date(start)) return 'End date cannot be before Start date.';
      return '';
    }
    default:
      return '';
  }
};

const validateAllCampaignFields = (values) => {
  const errors = {};
  ['name', 'description', 'channel', 'status', 'budget', 'spent', 'performance', 'conversionRate', 'reach', 'leadsGenerated', 'startDate', 'endDate'].forEach((field) => {
    const message = validateCampaignField(field, values[field], values);
    if (message) errors[field] = message;
  });
  return errors;
};

function CampaignForm({ open, onClose, onSave, campaign, saving }) {
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [values, setValues] = useState(() => campaign ? {
    name: campaign.name || '',
    description: campaign.description || '',
    channel: campaign.channel || 'email',
    status: campaign.status || 'draft',
    budget: campaign.budget || 0,
    spent: campaign.spent || 0,
    performance: campaign.performance || 0,
    reach: campaign.reach || 0,
    leadsGenerated: campaign.leadsGenerated || 0,
    conversionRate: campaign.conversionRate || 0,
    assignedEmployee: campaign.assignedEmployee?._id || campaign.assignedEmployee || '',
    startDate: campaign.startDate ? campaign.startDate.slice(0, 10) : '',
    endDate: campaign.endDate ? campaign.endDate.slice(0, 10) : '',
  } : initialForm);

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const loadEmployees = async () => {
      setEmployeesLoading(true);
      try {
        const { data } = await api.get('/employees/assignable');
        if (!cancelled) setEmployees(data?.data?.employees || []);
      } catch {
        if (!cancelled) setEmployees([]);
      } finally {
        if (!cancelled) setEmployeesLoading(false);
      }
    };
    loadEmployees();
    return () => { cancelled = true; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setValues(campaign ? {
      name: campaign.name || '',
      description: campaign.description || '',
      channel: campaign.channel || 'email',
      status: campaign.status || 'draft',
      budget: campaign.budget || 0,
      spent: campaign.spent || 0,
      performance: campaign.performance || 0,
      reach: campaign.reach || 0,
      leadsGenerated: campaign.leadsGenerated || 0,
      conversionRate: campaign.conversionRate || 0,
      assignedEmployee: campaign.assignedEmployee?._id || campaign.assignedEmployee || '',
      startDate: campaign.startDate ? campaign.startDate.slice(0, 10) : '',
      endDate: campaign.endDate ? campaign.endDate.slice(0, 10) : '',
    } : initialForm);
    setErrors({});
    setTouched({});
  }, [campaign, open]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);

    // Re-validate ALL fields against the latest values so dependent-field
    // errors (spent↔budget, leadsGenerated↔reach, startDate↔endDate) are
    // cleared as soon as their related field becomes valid. Otherwise a stale
    // error stays in state and permanently disables the submit button.
    setErrors(validateAllCampaignFields(nextValues));
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    // Re-validate all fields on blur as well, for consistency with handleChange.
    setErrors(validateAllCampaignFields(values));
  };

  const submit = async (event) => {
    event.preventDefault();
    const next = validateAllCampaignFields(values);
    setErrors(next);
    setTouched(Object.keys(values).reduce((acc, key) => ({ ...acc, [key]: true }), {}));
    if (Object.keys(next).length) return;

    const payload = {
      ...values,
      name: values.name.trim(),
      description: values.description.trim(),
      budget: Number(values.budget),
      spent: Number(values.spent || 0),
      performance: Number(values.performance || 0),
      reach: Number(values.reach || 0),
      leadsGenerated: Number(values.leadsGenerated || 0),
      conversionRate: Number(values.conversionRate || 0),
      assignedEmployee: values.assignedEmployee || null,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
    };

    const serverErrors = await onSave(payload);
    if (serverErrors && typeof serverErrors === 'object') {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  };

  const allValid = Object.keys(errors).length === 0
    && Object.keys(validateAllCampaignFields(values)).length === 0;

  const fieldClass = (name) => `field ${errors[name] ? 'field-error' : ''}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={campaign ? 'Edit Campaign' : 'Create Campaign'}
      subtitle={campaign ? `Update ${campaign.name}` : 'Launch a new marketing initiative'}
      footer={
        <>
          <button type="button" className="button-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="campaign-form" className="button" disabled={saving || !allValid}>
            {saving
              ? <><span className="spinner" aria-hidden="true" /> Saving…</>
              : campaign ? 'Save Changes' : 'Create Campaign'}
          </button>
        </>
      }
    >
      <form id="campaign-form" onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">Name *</label>
          <input name="name" value={values.name} onChange={handleChange} onBlur={handleBlur} className={fieldClass('name')} placeholder="Campaign name" />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">Description *</label>
          <textarea name="description" value={values.description} onChange={handleChange} onBlur={handleBlur} className={`${fieldClass('description')} min-h-24`} placeholder="Campaign objective and notes" />
          {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Assign Employee</label>
            <select name="assignedEmployee" value={values.assignedEmployee} onChange={handleChange} className="field">
              <option value="">{employeesLoading ? 'Loading employees...' : 'Unassigned'}</option>
              {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}{employee.position ? ` - ${employee.position}` : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Channel *</label>
            <select name="channel" value={values.channel} onChange={handleChange} onBlur={handleBlur} className={fieldClass('channel')}>
              <option value="" disabled>Select channel</option>
              {channelOptions.slice(1).map((value) => <option key={value} value={value}>{channelLabels[value] || value}</option>)}
            </select>
            {errors.channel && <p className="mt-1 text-xs text-rose-600">{errors.channel}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Status *</label>
            <select name="status" value={values.status} onChange={handleChange} onBlur={handleBlur} className={fieldClass('status')}>
              <option value="" disabled>Select status</option>
              {statusOptions.slice(1).map((value) => <option key={value} value={value}>{statusLabels[value] || value}</option>)}
            </select>
            {errors.status && <p className="mt-1 text-xs text-rose-600">{errors.status}</p>}
          </div>
        </div>

<div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Budget *</label>
            <input name="budget" type="number" min="0" step="any" value={values.budget} onChange={handleChange} onBlur={handleBlur} className={fieldClass('budget')} placeholder="Enter budget amount" />
            {errors.budget && <p className="mt-1 text-xs text-rose-600">{errors.budget}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Spent</label>
            <input name="spent" type="number" min="0" step="any" value={values.spent} onChange={handleChange} onBlur={handleBlur} className={fieldClass('spent')} placeholder="0" />
            {errors.spent && <p className="mt-1 text-xs text-rose-600">{errors.spent}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Performance %</label>
            <input name="performance" type="number" min="0" max="100" step="any" value={values.performance} onChange={handleChange} onBlur={handleBlur} className={fieldClass('performance')} placeholder="0" />
            {errors.performance && <p className="mt-1 text-xs text-rose-600">{errors.performance}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Conversion %</label>
            <input name="conversionRate" type="number" min="0" max="100" step="any" value={values.conversionRate} onChange={handleChange} onBlur={handleBlur} className={fieldClass('conversionRate')} placeholder="0" />
            {errors.conversionRate && <p className="mt-1 text-xs text-rose-600">{errors.conversionRate}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Reach</label>
            <input name="reach" type="number" min="0" step="1" value={values.reach} onChange={handleChange} onBlur={handleBlur} className={fieldClass('reach')} placeholder="0" />
            {errors.reach && <p className="mt-1 text-xs text-rose-600">{errors.reach}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Leads Generated</label>
            <input name="leadsGenerated" type="number" min="0" step="1" value={values.leadsGenerated} onChange={handleChange} onBlur={handleBlur} className={fieldClass('leadsGenerated')} placeholder="0" />
            {errors.leadsGenerated && <p className="mt-1 text-xs text-rose-600">{errors.leadsGenerated}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Start Date *</label>
            <input name="startDate" type="date" value={values.startDate} onChange={handleChange} onBlur={handleBlur} className={fieldClass('startDate')} />
            {errors.startDate && <p className="mt-1 text-xs text-rose-600">{errors.startDate}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">End Date *</label>
            <input name="endDate" type="date" value={values.endDate} onChange={handleChange} onBlur={handleBlur} className={fieldClass('endDate')} />
            {errors.endDate && <p className="mt-1 text-xs text-rose-600">{errors.endDate}</p>}
          </div>
        </div>
      </form>
    </Modal>
  );
}
