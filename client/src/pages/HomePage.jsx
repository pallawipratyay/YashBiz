import { ArrowRight, BarChart3, ShieldCheck, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

const highlights = [
  { icon: UsersRound, label: 'Customer relationships', description: 'Keep every customer interaction in one focused workspace.' },
  { icon: BarChart3, label: 'Marketing intelligence', description: 'Turn campaign activity into clear, actionable performance data.' },
  { icon: ShieldCheck, label: 'Built for teams', description: 'Secure access and a scalable foundation for your growing business.' },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white sm:px-10 lg:px-16">
      <nav className="mx-auto flex max-w-6xl items-center justify-between">
        <Link to="/home" className="text-lg font-bold tracking-tight">YashBiz <span className="text-blue-400">Marketing</span></Link>
        <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10">Sign in</Link>
      </nav>

      <section className="mx-auto grid max-w-6xl items-center gap-14 py-20 lg:grid-cols-[1.1fr_.9fr] lg:py-28">
        <div>
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.2em] text-blue-400">Marketing CRM</p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">Build better customer relationships, from first touch to loyal advocate.</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">YashBiz Marketing gives your team one professional place to manage customers, leads, campaigns, and measurable growth.</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold shadow-lg shadow-blue-500/20 transition hover:bg-blue-400">Create account <ArrowRight size={18} /></Link>
            <Link to="/login" className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-slate-500 hover:bg-white/5">Open workspace</Link>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-800 to-slate-900 p-6 shadow-2xl shadow-blue-950/30">
          <p className="text-sm font-semibold text-slate-400">Your marketing command center</p>
          <div className="mt-6 space-y-4">
            {highlights.map(({ icon: Icon, label, description }) => (
              <article key={label} className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-500/15 text-blue-300"><Icon size={20} /></span>
                <div><h2 className="font-bold">{label}</h2><p className="mt-1 text-sm leading-6 text-slate-400">{description}</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
