import { Component, useEffect, useState } from 'react';
import CustomerForm from '../components/customers/CustomerForm';
import CustomerTable from '../components/customers/CustomerTable';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import { toast } from '../components/ui/Toast';
import api, { apiError } from '../lib/api';

const statuses = ['', 'active', 'inactive', 'prospect'];
const defaultPagination = { page: 1, totalPages: 1, total: 0, hasNextPage: false, hasPrevPage: false };

const formatCustomerDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
};

class CustomersErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <><PageHeader title="Customers" description="Search and manage your customer relationships." /><div className="card text-center"><p className="text-sm text-slate-600 dark:text-slate-300">We could not display customers right now.</p><button type="button" className="button mt-4" onClick={() => window.location.reload()}>Reload customers</button></div></>;
    }
    return this.props.children;
  }
}

function CustomersPageContent() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(defaultPagination);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [newNote, setNewNote] = useState('');

  const loadCustomers = async (page = pagination.page) => {
    setLoading(true); setError('');
    try {
      const { data } = await api.get('/customers', { params: { page, limit: 10, search: search || undefined, status: status || undefined } });
      const responseData = data?.data;
      const rawCustomers = responseData?.customers;
      const nextCustomers = Array.isArray(rawCustomers)
        ? rawCustomers
        : rawCustomers && typeof rawCustomers === 'object'
          ? [rawCustomers]
          : [];
      const nextPagination = responseData?.pagination && typeof responseData.pagination === 'object'
        ? responseData.pagination
        : {};

      setCustomers(nextCustomers);
      setPagination({
        ...defaultPagination,
        ...nextPagination,
        page: Number(nextPagination.page) || page,
        totalPages: Math.max(Number(nextPagination.totalPages) || 1, 1),
        total: Number(nextPagination.total) || 0,
        hasNextPage: Boolean(nextPagination.hasNextPage),
        hasPrevPage: Boolean(nextPagination.hasPrevPage),
      });
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadCustomers(1); }, [search, status]);

  const handleSearch = (event) => { event.preventDefault(); setSearch(searchInput.trim()); };
  const handleStatusChange = (event) => setStatus(event.target.value);
  const openCreate = () => { 
    setEditingCustomer(null); 
    setFormOpen(true); 
  };
  const openEdit = (customer) => { setEditingCustomer(customer); setFormOpen(true); };

  const saveCustomer = async (payload) => {
    setSaving(true);
    try {
      if (editingCustomer) {
        await api.put(`/customers/${editingCustomer._id}`, payload);
        toast('Customer updated successfully.');
      } else {
        await api.post('/customers', payload);
        toast('Customer created successfully.');
      }
      setFormOpen(false);
      setEditingCustomer(null);
      await loadCustomers(editingCustomer ? pagination.page : 1);
    } catch (requestError) {
      const errorMessage = apiError(requestError);
      if (errorMessage.includes('email') || errorMessage.includes('duplicate')) {
        toast('A customer with this email already exists.', 'error');
      } else {
        toast(errorMessage, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteCustomer = async () => {
    if (!customerToDelete) return;
    setSaving(true);
    try {
      await api.delete(`/customers/${customerToDelete._id}`);
      toast('Customer deleted successfully.');
      setCustomerToDelete(null);
      const page = customers.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      await loadCustomers(page);
    } catch (requestError) { toast(apiError(requestError), 'error'); }
    finally { setSaving(false); }
  };

  const viewCustomer = async (customer) => {
    setViewingCustomer(customer); setViewLoading(true);
    try {
      const { data } = await api.get(`/customers/${customer._id}`);
      setViewingCustomer(data?.data?.customer && typeof data.data.customer === 'object' ? data.data.customer : customer);
    }
    catch (requestError) { setViewingCustomer(null); toast(apiError(requestError), 'error'); }
    finally { setViewLoading(false); }
  };

  const handleAddNote = async (event) => {
    event.preventDefault();
    if (!viewingCustomer?._id || !newNote.trim()) return;

    try {
      const { data } = await api.post(`/customers/${viewingCustomer._id}/notes`, { message: newNote.trim() });
      setViewingCustomer(data.data.customer);
      setNewNote('');
      toast('Customer note added successfully.');
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!viewingCustomer?._id || !noteId) return;

    try {
      const { data } = await api.delete(`/customers/${viewingCustomer._id}/notes/${noteId}`);
      setViewingCustomer(data.data.customer);
      toast('Customer note deleted successfully.');
    } catch (requestError) {
      toast(apiError(requestError), 'error');
    }
  };

  return <><PageHeader title="Customers" description="Search and manage your customer relationships." actions={<div className="flex flex-wrap gap-2"><button onClick={openCreate} className="button">+ Add customer</button></div>} /><form onSubmit={handleSearch} className="mb-5 flex flex-col gap-3 sm:flex-row"><input className="field sm:max-w-sm" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name, email, company, or phone" /><select className="field sm:w-44" value={status} onChange={handleStatusChange}>{statuses.map((value) => <option key={value} value={value}>{value ? `${value[0].toUpperCase()}${value.slice(1)}` : 'All statuses'}</option>)}</select><button type="submit" className="button">Search</button></form>{error && <div className="alert flex items-center justify-between gap-3"><span>{error}</span><button onClick={() => loadCustomers()} className="font-bold underline">Retry</button></div>}<CustomerTable customers={customers} loading={loading} onView={viewCustomer} onEdit={openEdit} onDelete={setCustomerToDelete} />{!loading && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500"><p>{pagination.total} customer{pagination.total === 1 ? '' : 's'} found</p><div className="flex items-center gap-3"><button className="button-secondary !px-3 !py-2" disabled={!pagination.hasPrevPage} onClick={() => loadCustomers(pagination.page - 1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button className="button-secondary !px-3 !py-2" disabled={!pagination.hasNextPage} onClick={() => loadCustomers(pagination.page + 1)}>Next</button></div></div>}<CustomerForm 
  key={editingCustomer?._id || 'new'} 
  open={formOpen} 
  customer={editingCustomer} 
  saving={saving} 
  onClose={() => {
    if (!saving) {
      setFormOpen(false);
      setEditingCustomer(null);
    }
  }} 
  onSave={saveCustomer} 
/><ConfirmDialog open={Boolean(customerToDelete)} title="Delete customer?" message={`This will permanently delete ${customerToDelete?.name || 'this customer'}.`} confirmLabel="Delete customer" loading={saving} onCancel={() => !saving && setCustomerToDelete(null)} onConfirm={deleteCustomer} /><Modal open={Boolean(viewingCustomer)} onClose={() => setViewingCustomer(null)} title="Customer details" subtitle={viewLoading ? 'Loading customer details...' : viewingCustomer?.name}>{viewLoading ? <div className="py-8 text-center text-sm text-slate-500">Loading...</div> : viewingCustomer && <dl className="grid gap-4 text-sm sm:grid-cols-2">{[['Email', viewingCustomer.email || '—'], ['Phone', viewingCustomer.phone || '—'], ['Company', viewingCustomer.company || '—'], ['Status', viewingCustomer.status || '—'], ['Created', formatCustomerDate(viewingCustomer.createdAt)]].map(([label, value]) => <div key={label}><dt className="font-semibold text-slate-400">{label}</dt><dd className="mt-1 capitalize text-slate-800 dark:text-slate-100">{value}</dd></div>)}</dl>}</Modal></>;
}

export default function CustomersPage() {
  return <CustomersErrorBoundary><CustomersPageContent /></CustomersErrorBoundary>;
}
