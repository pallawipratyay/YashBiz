import { ArrowUpDown, Eye, Pencil, Power, Trash2 } from 'lucide-react';

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '--' : date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
};

const SortButton = ({ label, active, direction, onClick }) => (
  <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 font-semibold ${active ? 'text-slate-800' : 'text-slate-500'}`}>
    {label}
    <ArrowUpDown size={14} className={active ? 'text-blue-600' : 'text-slate-400'} />
    {active ? <span className="text-[10px] uppercase">{direction}</span> : null}
  </button>
);

export default function EmployeeTable({
  employees,
  loading,
  sortBy,
  sortOrder,
  onSort,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
}) {
  if (loading) {
    return (
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {['Employee', 'Department', 'Role', 'Joining', 'Salary', 'Status', 'Actions'].map((item) => <th key={item} className="px-5 py-3">{item}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, index) => (
                <tr key={index} className="animate-pulse border-t border-slate-100">
                  {Array.from({ length: 7 }, (_, cell) => <td key={cell} className="px-5 py-4"><div className="h-4 rounded bg-slate-200" /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (!employees.length) {
    return <div className="card text-center text-sm text-slate-500">No employees found. Adjust the filters or create a new employee.</div>;
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_60px_rgba(15,23,42,.08)]">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/90 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3"><SortButton label="Employee" active={sortBy === 'name'} direction={sortOrder} onClick={() => onSort('name')} /></th>
              <th className="px-5 py-3"><SortButton label="Department" active={sortBy === 'department'} direction={sortOrder} onClick={() => onSort('department')} /></th>
              <th className="px-5 py-3"><SortButton label="Role" active={sortBy === 'role'} direction={sortOrder} onClick={() => onSort('role')} /></th>
              <th className="px-5 py-3"><SortButton label="Joining" active={sortBy === 'hireDate'} direction={sortOrder} onClick={() => onSort('hireDate')} /></th>
              <th className="px-5 py-3"><SortButton label="Salary" active={sortBy === 'salary'} direction={sortOrder} onClick={() => onSort('salary')} /></th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((employee) => (
              <tr key={employee._id} className="transition hover:bg-slate-50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center overflow-hidden rounded-2xl bg-blue-100 text-xs font-bold text-blue-700">
                      {employee.profilePhoto ? <img src={employee.profilePhoto} alt={employee.name} className="h-full w-full object-cover" /> : (employee.name?.slice(0, 2) || 'EM').toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{employee.name}</p>
                      <p className="text-xs text-slate-400">{employee.employeeId || employee.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <p className="font-medium text-slate-700">{employee.department || '--'}</p>
                  <p className="text-xs text-slate-400">{employee.position || '--'}</p>
                </td>
                <td className="px-5 py-4"><span className="badge">{employee.role}</span></td>
                <td className="px-5 py-4 text-slate-600">{formatDate(employee.hireDate)}</td>
                <td className="px-5 py-4 text-slate-600">Rs. {Number(employee.salary || 0).toLocaleString('en-IN')}</td>
                <td className="px-5 py-4">
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${employee.status === 'active' ? 'bg-emerald-50 text-emerald-700' : employee.status === 'inactive' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'}`}>
                    {employee.status || (employee.isActive ? 'active' : 'inactive')}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => onView(employee)} className="rounded-xl bg-slate-100 p-2 text-slate-700 transition hover:bg-slate-200" aria-label={`View ${employee.name}`}><Eye size={16} /></button>
                    <button type="button" onClick={() => onEdit(employee)} className="rounded-xl bg-blue-50 p-2 text-blue-700 transition hover:bg-blue-100" aria-label={`Edit ${employee.name}`}><Pencil size={16} /></button>
                    <button type="button" onClick={() => onToggleStatus(employee)} className="rounded-xl bg-amber-50 p-2 text-amber-700 transition hover:bg-amber-100" aria-label={`Toggle ${employee.name} status`}><Power size={16} /></button>
                    <button type="button" onClick={() => onDelete(employee)} className="rounded-xl bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100" aria-label={`Delete ${employee.name}`}><Trash2 size={16} /></button>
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
