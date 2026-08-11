// ============================================================
//  YashBiz Marketing - CustomerTable
//  Renders the customer list with status badges and row actions.
//  - Pure presentational component (receives data + callbacks)
//  - Status colors are mapped here (single source of truth)
//  - Empty state when no customers match
// ============================================================
const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  inactive: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  prospect: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
};
const displayValue = (value, fallback = '—') => (
  (typeof value === 'string' || typeof value === 'number') && String(value).trim()
    ? String(value)
    : fallback
);

export default function CustomerTable({ customers, onView, onEdit, onDelete, loading }) {
  const customerList = Array.isArray(customers)
    ? customers
      .filter((customer) => customer && typeof customer === 'object')
      .map((customer) => ({
        ...customer,
        _id: displayValue(customer._id, ''),
        name: displayValue(customer.name),
        email: displayValue(customer.email),
        company: displayValue(customer.company),
        phone: displayValue(customer.phone),
        status: typeof customer.status === 'string' && customer.status ? customer.status : 'inactive',
      }))
    : [];

  if (loading) {
    return <div className="card text-center text-sm text-slate-500">Loading customers…</div>;
  }

  if (!customerList.length) {
    return <div className="card text-center text-sm text-slate-500">No customers found. Try adjusting your search or add a new customer.</div>;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800">
            <tr>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Email</th>
              <th className="px-5 py-3 font-semibold">Company</th>
              <th className="px-5 py-3 font-semibold">Phone</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {customerList.map((customer, index) => (
              <tr key={customer._id || customer.email || index} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="whitespace-nowrap px-5 py-3 font-semibold text-slate-800 dark:text-slate-100">{customer.name}</td>
                <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-300">{customer.email}</td>
                <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-300">{customer.company || '—'}</td>
                <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-300">{customer.phone || '—'}</td>
                <td className="whitespace-nowrap px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_STYLES[customer.status] || STATUS_STYLES.inactive}`}>
                    {customer.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => onView?.(customer)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300">
                      View
                    </button>
                    <button onClick={() => onEdit?.(customer)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300">
                      Edit
                    </button>
                    <button onClick={() => onDelete?.(customer)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
