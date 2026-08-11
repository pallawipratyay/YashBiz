import { BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler);

const currency = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function RevenueChart({ revenue = [] }) {
  const chartData = {
    labels: revenue.map((item) => item.label),
    datasets: [
      {
        label: 'Revenue',
        data: revenue.map((item) => item.total),
        borderColor: '#1d4ed8',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        fill: true,
        tension: 0.38,
        borderWidth: 3,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (context) => currency(context.raw) } },
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: '#94a3b8' } },
      y: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: '#eff6ff' },
        ticks: { color: '#94a3b8', callback: (value) => currency(value) },
      },
    },
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Performance overview</p>
        <h2 className="mt-1 text-lg font-bold text-slate-900">Revenue growth</h2>
        <p className="mt-1 text-sm text-slate-500">Revenue performance over the last 12 months</p>
      </div>
      <div className="mt-6 h-56">
        <Line data={chartData} options={options} />
      </div>
    </section>
  );
}

export function CustomerGrowthChart({ data = [] }) {
  const chartData = {
    labels: data.map((item) => item.label),
    datasets: [
      {
        label: 'New customers',
        data: data.map((item) => item.value),
        backgroundColor: '#60a5fa',
        borderRadius: 10,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (context) => `${context.raw} customers` } },
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: '#94a3b8' } },
      y: { beginAtZero: true, border: { display: false }, grid: { color: '#eff6ff' }, ticks: { color: '#94a3b8' } },
    },
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Growth</p>
        <h2 className="mt-1 text-lg font-bold text-slate-900">Customer growth</h2>
      </div>
      <div className="mt-6 h-56">
        <Bar data={chartData} options={options} />
      </div>
    </section>
  );
}

export function LeadConversionChart({ data = [] }) {
  const chartData = {
    labels: data.map((item) => item.label),
    datasets: [
      {
        label: 'Lead conversion',
        data: data.map((item) => item.value),
        borderColor: '#0f766e',
        backgroundColor: 'rgba(20, 184, 166, 0.22)',
        fill: true,
        tension: 0.35,
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (context) => `${context.raw}% conversion` } },
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: '#94a3b8' } },
      y: { beginAtZero: true, max: 100, border: { display: false }, grid: { color: '#eff6ff' }, ticks: { color: '#94a3b8', callback: (value) => `${value}%` } },
    },
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Conversion</p>
        <h2 className="mt-1 text-lg font-bold text-slate-900">Lead conversion</h2>
      </div>
      <div className="mt-6 h-56">
        <Line data={chartData} options={options} />
      </div>
    </section>
  );
}
