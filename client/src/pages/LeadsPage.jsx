import { Component, useCallback, useEffect, useState } from 'react';
import LeadForm from '../components/leads/LeadForm';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import DataTable from '../components/ui/DataTable';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import { toast } from '../components/ui/Toast';
import api, { apiError } from '../lib/api';

const statuses = ['', 'new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
const defaultPagination = { page: 1, totalPages: 1, total: 0, hasNextPage: false, hasPrevPage: false };

const formatLeadDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
};

class LeadsErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <><PageHeader title="Leads" description="Track and manage your sales pipeline." /><div className="card text-center"><p className="text-sm text-slate-600 dark:text-slate-300">We could not display leads right now.</p><button type="button" className="button mt-4" onClick={() => window.location.reload()}>Reload leads</button></div></>;
    }
    return this.props.children;
  }
}

function LeadsPageContent() {
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState(defaultPagination);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);
  const [viewingLead, setViewingLead] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const loadLeads = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/leads', { params: { page, limit: 10, search: search || undefined, status: status || undefined } });
      const responseData = data?.data;
      const rawLeads = responseData?.leads;
      const nextLeads = Array.isArray(rawLeads)
        ? rawLeads
        : rawLeads && typeof rawLeads === 'object'
          ? [rawLeads]
          : [];
      const nextPagination = responseData?.pagination && typeof responseData.pagination === 'object'
        ? responseData.pagination
        : {};

      setLeads(nextLeads);
      setPagination({
        ...defaultPagination,
        ...nextPagination,
        page: Number(nextPagination.page) || page,
        totalPages: Math.max(Number(nextPagination.totalPages) || 1, 1),
        total: Number(nextPagination.total) || 0,
        hasNextPage: Boolean(nextPagination.hasNextPage),
        hasPrevPage: Boolean(nextPagination.hasPrevPage),
      });
    } catch (requestError) {
      setError(apiError(requestError));
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => { loadLeads(1); }, [search, status, loadLeads]);

  const handleSearch = (event) => { event.preventDefault(); setSearch(searchInput.trim()); };
  const handleStatusChange = (event) => setStatus(event.target.value);
  const openCreate = () => { setEditingLead(null); setFormOpen(true); };
  const openEdit = (lead) => { setEditingLead(lead); setFormOpen(true); };

  const saveLead = async (payload) => {
    setSaving(true);
    try {
      if (editingLead) {
        await api.put(`/leads/${editingLead._id}`, payload);
        toast('Lead updated successfully.');
      } else {
        await api.post('/leads', payload);
        toast('Lead created successfully.');
      }
      setFormOpen(false);
      setEditingLead(null);
      await loadLeads(editingLead ? pagination.page : 1);
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteLead = async () => {
    if (!deletingLead) return;
    setSaving(true);
    try {
      await api.delete(`/leads/${deletingLead._id}`);
      toast('Lead deleted successfully.');
      setDeletingLead(null);
      const page = leads.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      await loadLeads(page);
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const viewLead = async (lead) => {
    setViewingLead(lead);
    setViewLoading(true);
    try {
      const { data } = await api.get(`/leads/${lead._id}`);
      setViewingLead(data?.data?.lead && typeof data.data.lead === 'object' ? data.data.lead : lead);
    } catch (requestError) {
      setViewingLead(null);
      toast(apiError(requestError), 'error');
    } finally {
      setViewLoading(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Lead', render: (lead) => <div><p className="font-semibold">{lead.name}</p><p className="text-xs text-slate-400">{lead.email}</p></div> },
    { key: 'source', label: 'Source', render: (lead) => <span className="capitalize">{lead.source || '—'}</span> },
    { key: 'status', label: 'Status', render: (lead) => <span className="badge">{lead.status || '—'}</span> },
    { key: 'assignedTo', label: 'Owner', render: (lead) => lead.assignedTo?.name || 'Unassigned' },
    { key: 'actions', label: 'Actions', render: (lead) => <div className="flex gap-2"><button onClick={() => viewLead(lead)} className="text-xs font-bold text-blue-700">View</button><button onClick={() => openEdit(lead)} className="text-xs font-bold text-blue-700">Edit</button><button onClick={() => setDeletingLead(lead)} className="text-xs font-bold text-rose-600">Delete</button></div> },
  ];

  return <><PageHeader title="Leads" description="Track and manage your sales pipeline." actions={<div className="flex flex-wrap gap-2"><button onClick={openCreate} className="button">+ Add lead</button></div>} /><form onSubmit={handleSearch} className="mb-5 flex flex-col gap-3 sm:flex-row"><input className="field sm:max-w-sm" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name, email, or phone" /><select className="field sm:w-44" value={status} onChange={handleStatusChange}>{statuses.map((value) => <option key={value} value={value}>{value ? `${value[0].toUpperCase()}${value.slice(1)}` : 'All statuses'}</option>)}</select><button type="submit" className="button">Search</button></form>{error && <div className="alert flex items-center justify-between gap-3"><span>{error}</span><button onClick={() => loadLeads()} className="font-bold underline">Retry</button></div>}{loading ? <div className="card py-10 text-center text-sm text-slate-500">Loading leads...</div> : <DataTable columns={columns} rows={leads} empty="No leads found. Click “Add lead” to create one." />}{!loading && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500"><p>{pagination.total} lead{pagination.total === 1 ? '' : 's'} found</p><div className="flex items-center gap-3"><button className="button-secondary !px-3 !py-2" disabled={!pagination.hasPrevPage} onClick={() => loadLeads(pagination.page - 1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button className="button-secondary !px-3 !py-2" disabled={!pagination.hasNextPage} onClick={() => loadLeads(pagination.page + 1)}>Next</button></div></div>}<LeadForm key={editingLead?._id || 'new'} open={formOpen} lead={editingLead} saving={saving} onClose={() => { if (!saving) { setFormOpen(false); setEditingLead(null); } }} onSave={saveLead} /><ConfirmDialog open={Boolean(deletingLead)} title="Delete lead?" message={`This will permanently delete ${deletingLead?.name || 'this lead'}.`} confirmLabel="Delete lead" loading={saving} onCancel={() => !saving && setDeletingLead(null)} onConfirm={deleteLead} /><Modal open={Boolean(viewingLead)} onClose={() => setViewingLead(null)} title="Lead details" subtitle={viewLoading ? 'Loading lead details...' : viewingLead?.name}>{viewLoading ? <div className="py-8 text-center text-sm text-slate-500">Loading...</div> : viewingLead && <dl className="grid gap-4 text-sm sm:grid-cols-2">{[['Email', viewingLead.email || '—'], ['Phone', viewingLead.phone || '—'], ['Source', viewingLead.source || '—'], ['Status', viewingLead.status || '—'], ['Owner', viewingLead.assignedTo?.name || 'Unassigned'], ['Created', formatLeadDate(viewingLead.createdAt)]].map(([label, value]) => <div key={label}><dt className="font-semibold text-slate-400">{label}</dt><dd className="mt-1 capitalize text-slate-800 dark:text-slate-100">{value}</dd></div>)}</dl>}</Modal></>;
}

export default function LeadsPage() {
  return <LeadsErrorBoundary><LeadsPageContent /></LeadsErrorBoundary>;
}
