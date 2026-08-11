import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  Clock,
  Contact,
  FileText,
  HelpCircle,
  Mail,
  Megaphone,
  PlayCircle,
  PlusCircle,
  Search,
  Settings,
  Target,
  Video,
  Users,
  UserPlus,
  CheckCircle2,
  BarChart3,
  LifeBuoy,
} from 'lucide-react';

const quickActions = [
  {
    icon: BookOpen,
    title: 'User Guide',
    description: 'Learn how to use the CRM.',
    to: '/customers',
    color: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  },
  {
    icon: HelpCircle,
    title: 'Frequently Asked Questions',
    description: 'Common questions and answers.',
    to: '/help-center',
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  {
    icon: PlayCircle,
    title: 'Video Tutorials',
    description: 'Coming Soon',
    to: '/help-center',
    color: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    badge: 'Coming Soon',
  },
  {
    icon: Contact,
    title: 'Contact Support',
    description: 'Email and support information.',
    to: '/help-center',
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
];

const gettingStarted = [
  {
    icon: UserPlus,
    title: 'Create your first Customer',
    description: 'Add a new customer profile and start tracking relationships.',
    to: '/customers',
  },
  {
    icon: PlusCircle,
    title: 'Add your first Lead',
    description: 'Capture new leads and route them to your sales team.',
    to: '/leads',
  },
  {
    icon: Megaphone,
    title: 'Create a Campaign',
    description: 'Launch marketing campaigns to reach your audience.',
    to: '/campaigns',
  },
  {
    icon: BarChart3,
    title: 'View Reports',
    description: 'Analyze your performance with visual reports and charts.',
    to: '/reports',
  },
  {
    icon: Settings,
    title: 'Manage Settings',
    description: 'Configure your account, team and workspace preferences.',
    to: '/settings',
  },
];

const faqs = [
  {
    question: 'How do I create a customer?',
    answer:
      "Navigate to the Customers page and click the \"Add Customer\" button. Fill in the customer's name, contact details, and any additional information. Once you save, the customer will appear in your customer list and be available across the CRM.",
  },
  {
    question: 'How do I assign a lead?',
    answer:
      "Open the Leads page, find the lead you want to assign, and use the assign option to select a team member or employee. The lead will be assigned to them and appear in their follow-up list for tracking.",
  },
  {
    question: 'How do I create a campaign?',
    answer:
      "Go to the Campaigns page and click \"New Campaign\". Choose a campaign type, set a name and audience, configure your messaging, and launch. You can track performance and results directly from the campaign detail view.",
  },
  {
    question: 'How do I export reports?',
    answer:
      "Open the Reports page and select the report you want to export. Use the export option to download the data. Reports can be exported in your preferred format for sharing and further analysis.",
  },
  {
    question: 'How do I reset my password?',
    answer:
      "On the login screen, click \"Forgot Password\". Enter your registered email address and follow the instructions sent to your inbox to create a new password. If you have trouble, contact support for assistance.",
  },
];

const supportDetails = [
  { icon: Mail, label: 'Support Email', value: 'support@yashbizcrm.com' },
  { icon: Clock, label: 'Business Hours', value: 'Monday-Friday' },
  { icon: Clock, label: 'Response Time', value: 'Within 24 hours' },
];

export default function HelpCenterPage() {
  const [openFaq, setOpenFaq] = useState(0);
  const [search, setSearch] = useState('');

  const toggleFaq = (index) => setOpenFaq((current) => (current === index ? -1 : index));

  return (
    <div className="space-y-8">
      {/* ================= Page Header ================= */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 shadow-lg shadow-blue-700/20 sm:p-8 dark:border-slate-800">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-indigo-400/20 blur-2xl" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-200">YashBiz CRM</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">Help Center</h1>
          <p className="mt-3 text-base text-blue-100">Find guides, tutorials and answers to common questions.</p>

          <div className="relative mt-6 max-w-xl">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search help articles..."
              className="w-full rounded-xl border-0 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 shadow-lg shadow-blue-900/10 outline-none ring-4 ring-transparent transition placeholder:text-slate-400 focus:ring-white/30"
            />
          </div>
        </div>
      </section>

      {/* ================= Quick Actions ================= */}
      <section>
        <div className="mb-4 flex items-center gap-3">
          <LifeBuoy size={20} className="text-blue-600 dark:text-blue-300" />
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">Quick Actions</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <Link
              key={action.title}
              to={action.to}
              className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,.035)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_16px_36px_rgba(37,99,235,.14)] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              {action.badge && (
                <span className="absolute right-4 top-4 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                  {action.badge}
                </span>
              )}
              <span className={`grid h-12 w-12 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${action.color}`}>
                <action.icon size={24} />
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100">{action.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{action.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ================= Getting Started ================= */}
      <section>
        <div className="mb-4 flex items-center gap-3">
          <Target size={20} className="text-blue-600 dark:text-blue-300" />
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">Getting Started</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {gettingStarted.map((item) => (
            <div
              key={item.title}
              className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,.035)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_16px_36px_rgba(37,99,235,.12)] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600 transition-transform duration-300 group-hover:scale-110 dark:bg-blue-500/15 dark:text-blue-300">
                <item.icon size={22} />
              </span>
              <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-slate-100">{item.title}</h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{item.description}</p>
              <Link
                to={item.to}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 transition hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-200"
              >
                Learn More
                <ChevronDown size={14} className="-rotate-90 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FAQ + Status + Contact ================= */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* FAQ accordion */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,.035)] sm:p-6 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-3">
            <HelpCircle size={20} className="text-blue-600 dark:text-blue-300" />
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={faq.question}
                  className={`overflow-hidden rounded-xl border transition-all duration-300 ${
                    isOpen
                      ? 'border-blue-200 bg-blue-50/50 dark:border-blue-500/30 dark:bg-blue-500/5'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(index)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
                  >
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{faq.question}</span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-blue-600 dark:text-blue-300' : ''}`}
                    />
                  </button>
                  <div
                    className="grid transition-all duration-300 ease-in-out"
                    style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <p className="px-4 pb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{faq.answer}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right column: Documentation status + Contact support */}
        <div className="space-y-6">
          {/* Documentation status */}
          <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/60 p-6 dark:border-amber-500/30 dark:bg-amber-500/5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                  <FileText size={22} />
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Documentation Status</h3>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                Coming Soon
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              The Help Center is currently under development. More tutorials, videos and guides will be added soon.
            </p>
          </div>

          {/* Contact support */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_20px_rgba(15,23,42,.035)] dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                <Contact size={22} />
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Contact Support</h3>
            </div>
            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <Mail size={18} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Support Email</p>
                  <a href="mailto:support@yashbizcrm.com" className="mt-0.5 block text-sm font-semibold text-blue-600 transition hover:text-blue-700 dark:text-blue-300">
                    support@yashbizcrm.com
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock size={18} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Business Hours</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-700 dark:text-slate-200">Monday-Friday</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">9:00 AM – 6:00 PM</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Response Time</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-700 dark:text-slate-200">Within 24 hours</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
