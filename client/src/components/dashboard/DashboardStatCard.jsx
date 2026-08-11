import { ArrowUpRight } from 'lucide-react';

export default function DashboardStatCard({ label, value, change, icon: Icon, iconClassName = 'bg-blue-50 text-blue-700' }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p></div><span className={`grid h-11 w-11 place-items-center rounded-xl ${iconClassName}`}><Icon size={21} /></span></div>
    {change && <p className="mt-4 flex items-center gap-1 text-xs font-semibold text-emerald-600"><ArrowUpRight size={14} />{change}<span className="font-medium text-slate-400">vs. last month</span></p>}
  </article>;
}
