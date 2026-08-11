import {
  BarChart3, Bell, BriefcaseBusiness, CalendarDays, CheckSquare2, ChevronLeft, ClipboardList,
  Coins, CreditCard, DollarSign, FileSpreadsheet, FolderKanban, LayoutDashboard,
  Mail, Megaphone, ReceiptText, Settings, Shield, Target,
  TrendingUp, UserPlus, UserRound, Users, Wallet,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardForRole } from '../../lib/roles';

const HELP_CENTER_PATH = '/help-center';
const shared = { profile: { label: 'My Profile', to: '/profile', icon: UserRound }, notifications: { label: 'Notifications', to: '/notifications', icon: Bell } };
const menus = {
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', to: '/users', icon: Users },
    { label: 'Roles & Permissions', to: '/roles', icon: Shield },
    { label: 'Employees', to: '/employees', icon: Users },
    { label: 'Leads', to: '/leads', icon: Target },
    { label: 'Customers', to: '/customers', icon: UserRound },
    { label: 'Sales', to: '/reports', icon: TrendingUp },
    { label: 'Marketing', to: '/campaigns', icon: Megaphone },
    { label: 'Accounts', to: '/reports', icon: ReceiptText },
    { label: 'Reports', to: '/reports', icon: BarChart3 },
    { label: 'Settings', to: '/settings', icon: Settings },
  ],
  hr: [
    { label: 'HR Dashboard', to: '/hr/dashboard', icon: LayoutDashboard },
    { label: 'Employees', to: '/employees', icon: Users },
    { label: 'Attendance', to: '/employees', icon: CalendarDays },
    { label: 'Leave', to: '/employees', icon: BriefcaseBusiness },
    { label: 'Recruitment', to: '/employees', icon: UserPlus },
    { label: 'Employee Documents', to: '/employees', icon: FileSpreadsheet },
    { label: 'Performance', to: '/employees', icon: TrendingUp },
    shared.profile, shared.notifications,
  ],
  sales_manager: [
    { label: 'Sales Dashboard', to: '/sales/dashboard', icon: LayoutDashboard },
    { label: 'Leads', to: '/leads', icon: Target },
    { label: 'Customers', to: '/customers', icon: UserRound },
    { label: 'Sales Team', to: '/employees', icon: Users },
    { label: 'Targets', to: '/reports', icon: TrendingUp },
    { label: 'Deals', to: '/leads', icon: FolderKanban },
    { label: 'Follow-ups', to: '/leads', icon: ClipboardList },
    { label: 'Sales Reports', to: '/reports', icon: BarChart3 },
    shared.notifications,
  ],
  sales_executive: [
    { label: 'My Dashboard', to: '/sales-executive/dashboard', icon: LayoutDashboard },
    { label: 'My Leads', to: '/leads', icon: Target },
    { label: 'My Customers', to: '/customers', icon: UserRound },
    { label: 'My Deals', to: '/leads', icon: FolderKanban },
    { label: 'My Follow-ups', to: '/leads', icon: ClipboardList },
    { label: 'My Tasks', to: '/reports', icon: CheckSquare2 },
    { label: 'My Orders', to: '/reports', icon: FileSpreadsheet },
    shared.profile, shared.notifications,
  ],
  marketing_manager: [
    { label: 'Marketing Dashboard', to: '/marketing/dashboard', icon: LayoutDashboard },
    { label: 'Campaigns', to: '/campaigns', icon: Megaphone },
    { label: 'Leads', to: '/leads', icon: Target },
    { label: 'Lead Sources', to: '/leads', icon: Mail },
    { label: 'Marketing Activities', to: '/campaigns', icon: ClipboardList },
    { label: 'Promotions', to: '/campaigns', icon: Megaphone },
    { label: 'Marketing Reports', to: '/reports', icon: BarChart3 },
    shared.notifications,
  ],
  accountant: [
    { label: 'Accounts Dashboard', to: '/accounts/dashboard', icon: LayoutDashboard },
    { label: 'Invoices', to: '/reports', icon: FileSpreadsheet },
    { label: 'Payments', to: '/reports', icon: CreditCard },
    { label: 'Expenses', to: '/reports', icon: DollarSign },
    { label: 'Transactions', to: '/reports', icon: Coins },
    { label: 'Outstanding Payments', to: '/reports', icon: Wallet },
    { label: 'Financial Reports', to: '/reports', icon: BarChart3 },
    shared.profile, shared.notifications,
  ],
  employee: [
    { label: 'My Dashboard', to: '/employee/dashboard', icon: LayoutDashboard },
    { label: 'My Tasks', to: '/reports', icon: CheckSquare2 },
    { label: 'My Attendance', to: '/employees', icon: CalendarDays },
    { label: 'My Leave', to: '/employees', icon: BriefcaseBusiness },
    { label: 'My Profile', to: '/profile', icon: UserRound },
    shared.notifications,
  ],
};

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const items = menus[user?.role] || [{ label: 'Dashboard', to: dashboardForRole(user?.role), icon: LayoutDashboard }];
  return <><>{open && <button aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" />}</><aside className={`fixed inset-y-0 z-40 flex w-72 flex-col bg-blue-700 px-4 py-5 text-blue-100 shadow-2xl shadow-blue-950/20 transition-transform duration-300 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}><div className="mb-9 flex items-center justify-between px-2"><NavLink to={dashboardForRole(user?.role)} onClick={onClose} className="flex items-center gap-3 text-white"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-lg font-black text-blue-700">Y</span><span><strong className="block text-base">YashBiz</strong><small className="text-[10px] font-bold tracking-[.2em] text-blue-200">MARKETING CRM</small></span></NavLink><button onClick={onClose} className="rounded-lg p-2 text-blue-100 hover:bg-white/10 lg:hidden" aria-label="Close menu"><ChevronLeft size={20} /></button></div><nav className="space-y-1">{items.map(({ label, to, icon: Icon }) => <NavLink key={label} to={to} end={to.includes('dashboard')} onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${isActive ? 'bg-white text-blue-700 shadow-lg shadow-blue-950/10' : 'hover:bg-white/10 hover:text-white'}`}><Icon size={19} />{label}</NavLink>)}</nav><NavLink to={HELP_CENTER_PATH} onClick={onClose} className="mt-auto block rounded-2xl bg-blue-800/60 p-4 ring-1 ring-white/10 transition hover:bg-blue-800/80 hover:ring-white/20"><p className="text-xs font-semibold text-blue-200">Need help?</p><p className="mt-1 text-sm font-bold text-white">Explore the help center</p><span className="mt-3 block text-xs font-bold text-blue-100 underline underline-offset-4 hover:text-white">View guides</span></NavLink></aside></>;
}
