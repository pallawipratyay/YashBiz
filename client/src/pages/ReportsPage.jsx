import { useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js';
import api, { apiError } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler);

const reportConfigs = [
  { key: 'daily', label: 'Daily Sales' },
  { key: 'sales', label: 'Monthly Sales' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'customers', label: 'Customers' },
  { key: 'leads', label: 'Leads' },
  { key: 'campaigns', label: 'Campaign Performance' },
];

const currency = (value = 0) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const formatSummaryValue = (label, value) => {
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  if (typeof value === 'string') return value;
  return '—';
};

// Normalize any date value to YYYY-MM-DD (the only format the Reports API accepts).
// Handles ISO strings, native date picker values, and DD-MM-YYYY / DD/MM/YYYY inputs.
const toISODate = (value) => {
  if (!value) return '';
  const str = String(value).trim();
  if (!str) return '';

  // Already ISO: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  // DD-MM-YYYY or DD/MM/YYYY → YYYY-MM-DD
  const ddmmyyyy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }

  // Fallback: parse via Date and format to ISO date
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

// Build a query object guaranteed to carry ISO dates (or be omitted) for the Reports API.
const buildQuery = (filters) => ({
  from: toISODate(filters.from) || undefined,
  to: toISODate(filters.to) || undefined,
  months: filters.months,
});

export default function ReportsPage() {
  const [reportType, setReportType] = useState('daily');
  const [report, setReport] = useState(null);
  const [filters, setFilters] = useState({ from: '', to: '', months: '12' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadReport = async (type = reportType, query = filters) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/reports/${type}`, { params: buildQuery(query) });
      setReport(data.data.report);
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(reportType, filters);
  }, [reportType]);

  const download = async (format) => {
    if (!report) return;
    try {
      const response = await api.get('/reports/export', {
        params: {
          report: reportType,
          format,
          ...buildQuery(filters),
        },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reportType}-report.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(apiError(requestError));
    }
  };

  const chartData = useMemo(() => {
    if (!report?.rows?.length) return null;

    if (reportType === 'daily' || reportType === 'sales') {
      return {
        labels: report.rows.map((row) => reportType === 'daily' ? row.date : row.month),
        datasets: [{
          label: reportType === 'daily' ? 'Daily sales' : 'Monthly sales',
          data: report.rows.map((row) => reportType === 'daily' ? row.totalSales : row.totalSales),
          backgroundColor: '#2563eb',
          borderRadius: 8,
          fill: true,
        }],
      };
    }

    if (reportType === 'revenue') {
      return {
        labels: report.rows.map((row) => row.date),
        datasets: [{
          label: 'Revenue',
          data: report.rows.map((row) => row.amount),
          borderColor: '#0ea5e9',
          backgroundColor: 'rgba(14, 165, 233, 0.18)',
          fill: true,
          tension: 0.35,
        }],
      };
    }

    if (reportType === 'customers') {
      const statusLabels = Object.keys(report.summary.byStatus || {});
      return {
        labels: statusLabels,
        datasets: [{
          label: 'Customers',
          data: statusLabels.map((key) => report.summary.byStatus[key]),
          backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'],
        }],
      };
    }

    if (reportType === 'leads') {
      const statusLabels = Object.keys(report.summary.byStatus || {});
      return {
        labels: statusLabels,
        datasets: [{
          label: 'Leads',
          data: statusLabels.map((key) => report.summary.byStatus[key]),
          backgroundColor: ['#0ea5e9', '#6366f1', '#14b8a6', '#f97316', '#ef4444'],
        }],
      };
    }

    if (reportType === 'campaigns') {
      return {
        labels: report.rows.map((row) => row.name),
        datasets: [{
          label: 'Performance',
          data: report.rows.map((row) => row.performance),
          backgroundColor: '#14b8a6',
          borderRadius: 8,
        }],
      };
    }

    return null;
  }, [report, reportType]);

  return (
    <>
      <PageHeader title="Reports" description="Review real business reporting data, apply filters, and export reports for stakeholders." />
      {error && <p className="alert">{error}</p>}

      <div className="mb-6 flex flex-wrap gap-2">
        {reportConfigs.map((item) => (
          <button key={item.key} onClick={() => setReportType(item.key)} className={reportType === item.key ? 'button' : 'button-secondary'}>
            {item.label}
          </button>
        ))}
      </div>

      <section className="card mb-6">
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="eyebrow">Data filters</p>
            <h2 className="mt-1 text-lg font-bold">Apply report range</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-sm font-medium text-slate-600">
              From
              <input type="date" className="field mt-1" value={filters.from} onChange={(event) => setFilters((prev) => ({ ...prev, from: event.target.value }))} />
            </label>
            <label className="text-sm font-medium text-slate-600">
              To
              <input type="date" className="field mt-1" value={filters.to} onChange={(event) => setFilters((prev) => ({ ...prev, to: event.target.value }))} />
            </label>
            <label className="text-sm font-medium text-slate-600">
              Months
              <input type="number" min="1" max="60" className="field mt-1" value={filters.months} onChange={(event) => setFilters((prev) => ({ ...prev, months: event.target.value }))} />
            </label>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="button" onClick={() => loadReport(reportType, filters)}>Apply filters</button>
          <button className="button-secondary" onClick={() => { setFilters({ from: '', to: '', months: '12' }); loadReport(reportType, { from: '', to: '', months: '12' }); }}>Reset</button>
          <button className="button-secondary" onClick={() => download('pdf')}>Export PDF</button>
          <button className="button" onClick={() => download('excel')}>Export Excel</button>
        </div>
      </section>

      {loading ? <p className="text-sm text-slate-500">Loading report…</p> : report && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Report output</p>
              <h2 className="mt-1 text-xl font-bold">{report.title}</h2>
            </div>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(report.summary || {}).filter(([, value]) => typeof value === 'number').map(([label, value]) => (
              <StatCard key={label} label={label.replace(/([A-Z])/g, ' $1')} value={label.toLowerCase().includes('revenue') || label.toLowerCase().includes('sales') || label.toLowerCase().includes('budget') || label.toLowerCase().includes('spent') ? currency(value) : formatSummaryValue(label, value)} accent={label.includes('Revenue') || label.includes('revenue') ? 'emerald' : 'blue'} />
            ))}
          </div>

          {chartData && (
            <section className="card mb-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="eyebrow">Chart</p>
                  <h2 className="mt-1 text-lg font-bold">Visual report</h2>
                </div>
              </div>
              <div className="h-72">
                {reportType === 'customers' || reportType === 'leads' ? (
                  <Doughnut data={chartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
                ) : reportType === 'revenue' ? (
                  <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
                ) : (
                  <Bar data={chartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
                )}
              </div>
            </section>
          )}

          <section className="card">
            <div className="mb-4">
              <p className="eyebrow">Report rows</p>
              <h2 className="mt-1 text-lg font-bold">Live API data</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-[.16em] text-slate-500">
                  <tr>
                    {report.columns.map((column) => <th key={column} className="px-4 py-3 font-semibold">{column}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.rows.map((row, index) => (
                    <tr key={`${row._id || index}-${row.date || row.month || row.name}`} className="hover:bg-slate-50">
                      {report.columns.map((column) => <td key={`${column}-${index}`} className="px-4 py-3">{typeof row[column] === 'number' ? row[column].toLocaleString('en-IN') : row[column] || '—'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
