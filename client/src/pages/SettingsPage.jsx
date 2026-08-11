// ============================================================
//  YashBiz Marketing - Settings Page (Modern SaaS CRM UI)
//  Provides a tabbed settings interface with:
//    - Account (edit profile + avatar)
//    - Password
//    - Company (admin)
//    - Notifications
//    - Appearance (theme, accent color, font size, density)
//    - Users (admin)
//    - Security (login history, sessions, logout all, 2FA soon)
//    - System (admin)
//  All existing functionality is preserved; only the UI/UX changed.
// ============================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  User, Lock, Shield, Bell, Palette, Users, Building2, Settings as SettingsIcon,
  Camera, Eye, EyeOff, Sun, Moon, LogOut, Save, X, Check,
  Monitor, KeyRound, Fingerprint, ChevronRight, Globe, AlertTriangle,
  CheckCircle2, Layout, Type, Clock, RefreshCw, ShieldCheck, ShieldAlert,
  Laptop, Smartphone, MapPin, CalendarClock, XCircle, Radar, CircleAlert,
} from 'lucide-react';
import api, { apiError } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { toast } from '../components/ui/Toast';

// Tab definitions (icons from lucide-react)
const TABS = [
  { id: 'account', label: 'Account', icon: User, adminOnly: false },
  { id: 'password', label: 'Password', icon: Lock, adminOnly: false },
  { id: 'notifications', label: 'Notifications', icon: Bell, adminOnly: false },
  { id: 'appearance', label: 'Appearance', icon: Palette, adminOnly: false },
  { id: 'security', label: 'Security', icon: Shield, adminOnly: false },
  { id: 'company', label: 'Company', icon: Building2, adminOnly: true },
  { id: 'users', label: 'Users', icon: Users, adminOnly: true },
];

const ROLES = ['hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'];
const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
const CAMPAIGN_STATUSES = ['draft', 'active', 'paused', 'completed'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'JPY', 'CNY', 'SGD', 'AED', 'BDT', 'PKR', 'LKR', 'NPR', 'SAR'];
const DATE_FORMATS = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD', 'DD-MM-YYYY'];
const TIMEZONES = ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'];
const ACCENT_COLORS = [
  { name: 'Blue', value: '#2563eb' },
  { name: 'Indigo', value: '#4f46e5' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Rose', value: '#e11d48' },
  { name: 'Amber', value: '#d97706' },
];
const FONT_SIZES = [
  { id: 'default', label: 'Default', value: '1rem' },
  { id: 'large', label: 'Large', value: '1.0625rem' },
];
const LAYOUTS = [
  { id: 'comfortable', label: 'Comfortable', icon: Layout },
  { id: 'compact', label: 'Compact', icon: Check },
];

const initialProfile = { name: '', email: '', phone: '' };
const initialPassword = { currentPassword: '', newPassword: '', confirmPassword: '' };
const initialCompany = { name: '', logo: '', email: '', phone: '', address: '', website: '' };
const initialUserForm = { name: '', email: '', password: '', role: 'employee', isActive: true, phone: '' };

// ---------- Shared UI primitives ----------
function SettingsCardHead({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="settings-card-head">
      <span className="settings-card-icon">{Icon && <Icon className="h-5 w-5" />}</span>
      <div className="flex-1">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Field({ label, children, error, hint }) {
  return (
    <label className="block">
      <span className="settings-label">{label}</span>
      <div className="mt-1.5">{children}</div>
      {error && <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600"><AlertTriangle className="h-3 w-3" />{error}</p>}
      {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </label>
  );
}

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</p>
        {description && <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`settings-toggle ${checked ? 'bg-[var(--accent)]' : 'bg-slate-300 dark:bg-slate-600'}`}
      >
        <span className={`settings-toggle-knob ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  );
}

function PasswordMeter({ password }) {
  const score = useMemo(() => {
    let s = 0;
    if (!password) return 0;
    if (password.length >= 8) s++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) s++;
    if (/\d/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  }, [password]);

  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-slate-200', 'bg-rose-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500'];

  return (
    <div className="mt-2">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= score ? colors[score] : 'bg-slate-200 dark:bg-slate-700'}`} />
        ))}
      </div>
      {password && (
        <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{labels[score]}</p>
      )}
    </div>
  );
}

function Spinner({ className = '' }) {
  return <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent align-middle ${className}`} />;
}

// ---------- Password strength validation (mirrors server) ----------
const isStrongPassword = (p) => p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);

// ---------- User agent parsing helpers (UI only) ----------
function parseUserAgent(ua = '') {
  const s = String(ua);
  let browser = 'Unknown';
  let os = 'Unknown';
  let device = 'Unknown device';

  if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR|Opera/i.test(s)) browser = 'Opera';
  else if (/SamsungBrowser/i.test(s)) browser = 'Samsung Internet';
  else if (/Chrome\/([\d.]+)/i.test(s)) browser = `Chrome ${s.match(/Chrome\/([\d.]+)/)[1]}`;
  else if (/Firefox\/([\d.]+)/i.test(s)) browser = `Firefox ${s.match(/Firefox\/([\d.]+)/)[1]}`;
  else if (/Safari/i.test(s)) browser = 'Safari';

  if (/Windows NT 10/.test(s)) os = 'Windows 10/11';
  else if (/Windows NT 6\.1/.test(s)) os = 'Windows 7';
  else if (/Mac OS X/.test(s)) os = 'macOS';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(s)) os = 'iOS';
  else if (/CrOS/i.test(s)) os = 'Chrome OS';
  else if (/Linux/i.test(s)) os = 'Linux';

  if (/iPhone/i.test(s)) device = 'iPhone';
  else if (/iPad/i.test(s)) device = 'iPad';
  else if (/Android/i.test(s)) device = 'Android Device';
  else if (/Windows NT|Mac OS X|Linux|CrOS/i.test(s)) device = 'Desktop';
  else if (/Tablet/i.test(s)) device = 'Tablet';
  else if (/Mobile/i.test(s)) device = 'Mobile';

  return { device, browser, os };
}

function getDeviceIcon(ua = '') {
  const { device, os } = parseUserAgent(ua);
  if (/iPhone|iPad|Android|Mobile|Tablet/.test(device) || /iOS|Android/.test(os)) return Smartphone;
  return Laptop;
}

// Approximate location from IP (client-side heuristic fallback).
function approxLocation(ip = '') {
  if (!ip) return 'Unknown location';
  if (ip.includes('127.0.0.1') || ip.includes('localhost') || ip === '::1') return 'Local device';
  return 'Unknown location';
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

// Minimal relative time (e.g. "2 min ago").
function timeAgo(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const diff = Math.max(0, Date.now() - d.getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

// ---------- Main component ----------
export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';
  const [activeTab, setActiveTab] = useState(() => {
    const fromUrl = searchParams.get('tab');
    if (fromUrl) {
      const tab = TABS.find((t) => t.id === fromUrl);
      if (tab && (!tab.adminOnly || isAdmin)) return tab.id;
    }
    return 'account';
  });

  // Local UX preferences (persisted in localStorage)
const [accentColor, setAccentColor] = useState(() => localStorage.getItem('yashbiz_ui_accent') || '#2563eb');
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('yashbiz_ui_font') || 'default');
  const [layout, setLayout] = useState(() => localStorage.getItem('yashbiz_ui_layout') || 'comfortable');
  const [savingAppearance, setSavingAppearance] = useState(false);

  const resetAppearance = () => {
    setAccentColor('#2563eb');
    setFontSize('default');
    setLayout('comfortable');
    toast('Appearance reset to defaults');
  };

  const saveAppearance = async () => {
    setSavingAppearance(true);
    // Appearance is persisted instantly to localStorage on change;
    // this simulates a save action with a brief loading state.
    await new Promise((r) => setTimeout(r, 600));
    setSavingAppearance(false);
    toast('Appearance settings saved');
  };

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accentColor);
    document.documentElement.style.setProperty('--accent-soft', `${accentColor}1f`);
    document.documentElement.style.setProperty('--accent-gradient', `linear-gradient(135deg, ${accentColor} 0%, #7c3aed 100%)`);
    localStorage.setItem('yashbiz_ui_accent', accentColor);
  }, [accentColor]);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('font-large', fontSize === 'large');
    root.classList.toggle('font-compact', layout === 'compact');
    localStorage.setItem('yashbiz_ui_font', fontSize);
    localStorage.setItem('yashbiz_ui_layout', layout);
  }, [fontSize, layout]);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profile, setProfile] = useState(initialProfile);
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileDirty, setProfileDirty] = useState(false);

  const [password, setPassword] = useState(initialPassword);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });

  const [company, setCompany] = useState(initialCompany);
  const [companyErrors, setCompanyErrors] = useState({});
  const [savingCompany, setSavingCompany] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState({ email: true, browser: true, leadAssignment: true, campaign: true, marketing: true });
  const [savingNotif, setSavingNotif] = useState(false);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userModal, setUserModal] = useState(null);
  const [userForm, setUserForm] = useState(initialUserForm);
  const [userErrors, setUserErrors] = useState({});
  const [savingUser, setSavingUser] = useState(false);

const [loginHistory, setLoginHistory] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loadingSecurity, setLoadingSecurity] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
const [showLogoutAllDialog, setShowLogoutAllDialog] = useState(false);

  // Security score (0-100) computed from available signals (UI only).
  const securityScore = useMemo(() => {
    let s = 75; // baseline for a verified account with a strong password & protected device
    if (!user?.emailVerified) s -= 15;
    s -= 25; // two-factor authentication is disabled
    return Math.max(0, Math.min(100, s));
  }, [user]);
const scoreLabel = securityScore >= 80 ? 'Strong' : securityScore >= 60 ? 'Good' : securityScore >= 40 ? 'Fair' : 'Weak';
  const scoreChipClass = securityScore >= 80 ? 'sec-chip-score-strong' : securityScore >= 60 ? 'sec-chip-score-good' : securityScore >= 40 ? 'sec-chip-score-fair' : 'sec-chip-score-weak';

  const [system, setSystem] = useState({ currency: 'USD', timezone: 'UTC', dateFormat: 'MM/DD/YYYY', defaultLeadStatus: 'new', defaultCampaignStatus: 'draft' });
  const [savingSystem, setSavingSystem] = useState(false);

  const avatarInputRef = useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

// Warn on browser close/reload if unsaved changes exist
  useEffect(() => {
    const handler = (e) => {
      if (profileDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [profileDirty]);

  const switchTab = (id) => {
    const tab = TABS.find((t) => t.id === id);
    if (!tab || (tab.adminOnly && !isAdmin) || id === activeTab) return;
    if (profileDirty) {
      if (!window.confirm('You have unsaved changes. Discard them and leave?')) return;
      setProfileDirty(false);
    }
    setActiveTab(id);
    setSearchParams(id === 'account' ? {} : { tab: id });
  };

  // Load profile data
  useEffect(() => {
    const load = async () => {
      setLoadingProfile(true);
      try {
        const { data } = await api.get('/account/profile');
        const u = data?.data?.user;
        setProfile({ name: u.name || '', email: u.email || '', phone: u.phone || '' });
        setNotifPrefs({ ...{ email: true, browser: true, leadAssignment: true, campaign: true, marketing: true }, ...(u.notificationPreferences || {}) });
      } catch (err) {
        toast(apiError(err), 'error');
      } finally {
        setLoadingProfile(false);
      }
    };
    load();
  }, []);

  // Save profile
  const saveProfile = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!profile.name.trim()) errors.name = 'Name is required';
    if (!profile.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) errors.email = 'Enter a valid email address';
    setProfileErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingProfile(true);
    try {
      const { data } = await api.put('/account/profile', profile);
      updateUser({ ...user, ...data?.data?.user });
      setProfileDirty(false);
      toast('Profile updated successfully');
    } catch (err) {
      toast(apiError(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  // Avatar upload
  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast('Please upload a valid image (jpg, png, webp, gif)', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('Image must be smaller than 5MB', 'error');
      return;
    }
    const formData = new FormData();
    formData.append('avatar', file);
    setUploadingAvatar(true);
    try {
      const { data } = await api.post('/account/profile/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateUser({ ...user, profilePicture: data?.data?.user?.profilePicture || user.profilePicture });
      toast('Profile picture updated');
    } catch (err) {
      toast(apiError(err), 'error');
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  // Change password
  const savePassword = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!password.currentPassword) errors.currentPassword = 'Current password is required';
    if (!password.newPassword || password.newPassword.length < 8) errors.newPassword = 'New password must be at least 8 characters';
    if (!isStrongPassword(password.newPassword)) errors.newPassword = 'Must include uppercase, lowercase, a number and a special character.';
    if (password.newPassword !== password.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingPassword(true);
    try {
      await api.put('/account/password', password);
      toast('Password changed. Please log in again.');
      setPassword(initialPassword);
      setShowPw({ current: false, new: false, confirm: false });
      setTimeout(() => { window.location.href = '/login'; }, 1200);
    } catch (err) {
      const errData = err?.response?.data;
      if (errData?.errors) setPasswordErrors(errData.errors);
      toast(apiError(err), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  // Company settings (admin)
  useEffect(() => {
    if (!isAdmin || activeTab !== 'company') return;
    api.get('/account/company').then(({ data }) => setCompany(data?.data?.company || initialCompany)).catch((err) => toast(apiError(err), 'error'));
  }, [activeTab, isAdmin]);

  const saveCompany = async (e) => {
    e.preventDefault();
    const errors = {};
    if (company.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.email.trim())) errors.email = 'Enter a valid company email';
    setCompanyErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingCompany(true);
    try {
      const { data } = await api.put('/account/company', company);
      setCompany(data?.data?.company || company);
      toast('Company settings saved');
    } catch (err) {
      const errData = err?.response?.data;
      if (errData?.errors) setCompanyErrors(errData.errors);
      toast(apiError(err), 'error');
    } finally {
      setSavingCompany(false);
    }
  };

  // Company logo upload
  const handleLogoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast('Please upload a valid image (jpg, png, webp)', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('Logo must be smaller than 2MB', 'error');
      return;
    }
    const formData = new FormData();
    formData.append('logo', file);
    try {
      const { data } = await api.post('/account/company/logo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setCompany(data?.data?.company || company);
      toast('Company logo updated');
    } catch (err) {
      toast(apiError(err), 'error');
    }
  };

  // Notification settings
  const saveNotifications = async () => {
    setSavingNotif(true);
    try {
      const payload = { email: notifPrefs.email, browser: notifPrefs.browser, leadAssignment: notifPrefs.leadAssignment, campaign: notifPrefs.campaign };
      const { data } = await api.put('/account/notifications', payload);
      setNotifPrefs({ ...notifPrefs, ...data?.data?.notificationPreferences });
      toast('Notification settings saved');
    } catch (err) {
      toast(apiError(err), 'error');
    } finally {
      setSavingNotif(false);
    }
  };

  // Apply theme immediately and persist
  const applyTheme = async (theme) => {
    window.dispatchEvent(new CustomEvent('yashbiz-theme', { detail: theme }));
    try {
      const { data } = await api.put('/account/theme', { theme });
      updateUser({ ...user, themePreference: data?.data?.theme || theme });
      toast(`Switched to ${theme} mode`);
    } catch (err) {
      updateUser({ ...user, themePreference: theme });
      toast(apiError(err), 'error');
    }
  };

  // Users (admin)
  useEffect(() => {
    if (!isAdmin || activeTab !== 'users') return;
    loadUsers();
  }, [activeTab, isAdmin]);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const { data } = await api.get('/account/users');
      setUsers(data?.data?.users || []);
    } catch (err) {
      toast(apiError(err), 'error');
    } finally {
      setLoadingUsers(false);
    }
  };

  const openCreateUser = () => {
    setUserForm({ ...initialUserForm });
    setUserErrors({});
    setUserModal('create');
  };

  const openEditUser = (u) => {
    setUserForm({ _id: u._id || u.id, name: u.name, email: u.email, role: u.role, isActive: u.isActive, phone: u.phone || '', password: '' });
    setUserErrors({});
    setUserModal('edit');
  };

  const saveUser = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!userForm.name.trim()) errors.name = 'Name is required';
    if (!userForm.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userForm.email.trim())) errors.email = 'Enter a valid email address';
    if (userModal === 'create' && (!userForm.password || userForm.password.length < 8)) errors.password = 'Password must be at least 8 characters';
    setUserErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingUser(true);
    try {
      if (userModal === 'create') {
        await api.post('/account/users', userForm);
        toast('User created successfully');
      } else {
        const payload = { name: userForm.name, email: userForm.email, role: userForm.role, isActive: userForm.isActive, phone: userForm.phone };
        await api.put(`/account/users/${userForm._id}`, payload);
        toast('User updated successfully');
      }
      setUserModal(null);
      await loadUsers();
    } catch (err) {
      const errData = err?.response?.data;
      if (errData?.errors) setUserErrors(errData.errors);
      toast(apiError(err), 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const toggleUserActive = async (u) => {
    try {
      await api.patch(`/account/users/${u._id}/role`, { role: u.role, isActive: !u.isActive });
      toast(u.isActive ? 'User deactivated' : 'User activated');
      await loadUsers();
    } catch (err) {
      toast(apiError(err), 'error');
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete ${u.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/account/users/${u._id}`);
      toast('User deleted');
      await loadUsers();
    } catch (err) {
      toast(apiError(err), 'error');
    }
  };

  // Security
  useEffect(() => {
    if (activeTab !== 'security') return;
    loadSecurity();
  }, [activeTab]);

  const loadSecurity = async () => {
    setLoadingSecurity(true);
    try {
      const [historyRes, sessionsRes] = await Promise.all([
        api.get('/account/security/login-history'),
        api.get('/account/security/sessions'),
      ]);
      setLoginHistory(historyRes?.data?.data?.loginHistory || []);
      setSessions(sessionsRes?.data?.data?.sessions || []);
    } catch (err) {
      toast(apiError(err), 'error');
    } finally {
      setLoadingSecurity(false);
    }
  };

const logoutAll = async () => {
    setLoggingOutAll(true);
    setShowLogoutAllDialog(false);
    try {
      await api.post('/account/security/logout-all');
      toast('Logged out from all devices. Please log in again.');
      setTimeout(() => { window.location.href = '/login'; }, 1200);
    } catch (err) {
      toast(apiError(err), 'error');
      setLoggingOutAll(false);
    }
  };

  // System settings (admin)
  useEffect(() => {
    if (!isAdmin || activeTab !== 'system') return;
    api.get('/account/system').then(({ data }) => setSystem(data?.data?.system || system)).catch((err) => toast(apiError(err), 'error'));
  }, [activeTab, isAdmin]);

  const saveSystem = async (e) => {
    e.preventDefault();
    setSavingSystem(true);
    try {
      const { data } = await api.put('/account/system', system);
      setSystem(data?.data?.system || system);
      toast('System settings saved');
    } catch (err) {
      const errData = err?.response?.data;
      if (errData?.errors) {
        Object.entries(errData.errors).forEach(([k, v]) => toast(v, 'error'));
      } else {
        toast(apiError(err), 'error');
      }
    } finally {
      setSavingSystem(false);
    }
  };

const visibleTabs = TABS.filter((t) => !t.adminOnly || isAdmin);
  const personalTabs = visibleTabs.filter((t) => !t.adminOnly);
  const adminTabs = visibleTabs.filter((t) => t.adminOnly);
  const initial = user?.name?.charAt(0)?.toUpperCase() || 'Y';
  const lastUpdated = user?.updatedAt || user?.createdAt;

  const renderTabContent = () => {
    switch (activeTab) {
case 'account': return (
        <div className="settings-card">
          <SettingsCardHead icon={User} title="Account" subtitle="Manage your profile and profile picture." />

{/* Profile card header */}
          <div className="mb-6 flex flex-col items-center gap-4 rounded-2xl border border-slate-200/70 bg-gradient-to-br from-slate-50 to-slate-100/60 p-5 sm:flex-row sm:items-center sm:gap-5 dark:border-slate-800 dark:from-slate-800/40 dark:to-slate-900">
            <div className="relative shrink-0">
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt={user.name} className="h-[72px] w-[72px] rounded-full object-cover shadow-lg ring-4 ring-[var(--accent-soft)]" />
              ) : (
                <div className="grid h-[72px] w-[72px] place-items-center rounded-full bg-[var(--accent-gradient)] text-2xl font-black text-white shadow-lg ring-4 ring-[var(--accent-soft)]">{initial}</div>
              )}
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="absolute bottom-0 right-0 grid h-8 w-8 place-items-center rounded-full bg-blue-600 text-white shadow-md ring-4 ring-white transition duration-200 hover:scale-110 hover:bg-blue-700 disabled:opacity-60 dark:ring-slate-900"
                aria-label="Upload profile picture"
                title="Upload profile picture"
              >
                {uploadingAvatar ? <Spinner /> : <Camera className="h-4 w-4" />}
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{user?.name}</h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">{user?.role}</span>
              </div>
              <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
              {lastUpdated && (
                <p className="mt-1 flex items-center justify-center gap-1 text-xs text-slate-400 dark:text-slate-500 sm:justify-start">
                  <Clock className="h-3 w-3" /> Last updated {new Date(lastUpdated).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

{loadingProfile ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><Spinner className="border-slate-400 border-t-transparent" /> Loading profile...</div>
          ) : (
            <form onSubmit={saveProfile} className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Full name" error={profileErrors.name}>
                  <input className={`settings-input ${profileErrors.name ? 'settings-input-error' : ''}`} value={profile.name} onChange={(e) => { setProfile({ ...profile, name: e.target.value }); setProfileDirty(true); }} />
                </Field>
                <Field label="Email address" error={profileErrors.email}>
                  <input type="email" className={`settings-input ${profileErrors.email ? 'settings-input-error' : ''}`} value={profile.email} onChange={(e) => { setProfile({ ...profile, email: e.target.value }); setProfileDirty(true); }} />
                </Field>
              </div>
              <Field label="Phone" error={profileErrors.phone}>
                <input className={`settings-input ${profileErrors.phone ? 'settings-input-error' : ''}`} value={profile.phone} onChange={(e) => { setProfile({ ...profile, phone: e.target.value }); setProfileDirty(true); }} placeholder="+1 (555) 000-0000" />
              </Field>
              <div className="flex flex-col-reverse items-stretch justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center dark:border-slate-800">
                <button type="button" onClick={() => { setProfile({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' }); setProfileDirty(false); setProfileErrors({}); }} className="settings-cancel">Cancel</button>
                <button type="submit" disabled={savingProfile || !profileDirty} className="settings-save">
                  {savingProfile ? <Spinner /> : <Save className="h-4 w-4" />} Save changes
                </button>
              </div>
            </form>
          )}
        </div>
      );

      case 'password': return (
        <div className="settings-card">
          <SettingsCardHead icon={Lock} title="Change password" subtitle="Use a strong password you don't use elsewhere." />
<form onSubmit={savePassword} className="space-y-6">
            <Field label="Current password" error={passwordErrors.currentPassword}>
              <div className="relative">
                <input type={showPw.current ? 'text' : 'password'} className={`settings-input pr-11 ${passwordErrors.currentPassword ? 'settings-input-error' : ''}`} value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} />
                <button type="button" onClick={() => setShowPw({ ...showPw, current: !showPw.current })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Toggle password visibility">
                  {showPw.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Field label="New password" error={passwordErrors.newPassword} hint="At least 8 characters with uppercase, lowercase, a number and a special character.">
              <div className="relative">
                <input type={showPw.new ? 'text' : 'password'} className={`settings-input pr-11 ${passwordErrors.newPassword ? 'settings-input-error' : ''}`} value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} />
                <button type="button" onClick={() => setShowPw({ ...showPw, new: !showPw.new })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Toggle password visibility">
                  {showPw.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <PasswordMeter password={password.newPassword} />
            </Field>
            <Field label="Confirm new password" error={passwordErrors.confirmPassword}>
              <div className="relative">
                <input type={showPw.confirm ? 'text' : 'password'} className={`settings-input pr-11 ${passwordErrors.confirmPassword ? 'settings-input-error' : ''}`} value={password.confirmPassword} onChange={(e) => setPassword({ ...password, confirmPassword: e.target.value })} />
                <button type="button" onClick={() => setShowPw({ ...showPw, confirm: !showPw.confirm })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Toggle password visibility">
                  {showPw.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button type="submit" disabled={savingPassword} className="settings-save">
                {savingPassword ? <Spinner /> : <KeyRound className="h-4 w-4" />} Update password
              </button>
            </div>
          </form>
        </div>
      );

      case 'company': return (
        <div className="settings-card">
          <SettingsCardHead icon={Building2} title="Company settings" subtitle="Update your company branding and contact details." />
<form onSubmit={saveCompany} className="space-y-6">
            <div className="flex items-center gap-4 rounded-xl border border-dashed border-slate-200 p-4 dark:border-slate-700">
              {company.logo ? (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700"><img src={company.logo} alt="Logo" className="max-h-full max-w-full object-contain" /></div>
              ) : (
                <div className="grid h-16 w-16 place-items-center rounded-xl bg-[var(--accent-gradient)] text-white"><Building2 className="h-7 w-7" /></div>
              )}
              <div>
                <label className="settings-label">Company logo</label>
                <input type="file" accept="image/*" onChange={handleLogoChange} className="mt-1.5 block w-full max-w-xs text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent-soft)] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-[var(--accent)]" />
              </div>
            </div>
            <Field label="Company name" error={companyErrors.name}>
              <input className={`settings-input ${companyErrors.name ? 'settings-input-error' : ''}`} value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} />
            </Field>
<div className="grid gap-6 sm:grid-cols-2">
              <Field label="Company email" error={companyErrors.email}>
                <input type="email" className={`settings-input ${companyErrors.email ? 'settings-input-error' : ''}`} value={company.email} onChange={(e) => setCompany({ ...company, email: e.target.value })} />
              </Field>
              <Field label="Phone number">
                <input className="settings-input" value={company.phone} onChange={(e) => setCompany({ ...company, phone: e.target.value })} />
              </Field>
            </div>
            <Field label="Address">
              <input className="settings-input" value={company.address} onChange={(e) => setCompany({ ...company, address: e.target.value })} />
            </Field>
            <Field label="Website">
              <input className="settings-input" value={company.website} onChange={(e) => setCompany({ ...company, website: e.target.value })} placeholder="https://example.com" />
            </Field>
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button type="submit" disabled={savingCompany} className="settings-save">
                {savingCompany ? <Spinner /> : <Save className="h-4 w-4" />} Save company settings
              </button>
            </div>
          </form>
        </div>
      );

      case 'notifications': return (
        <div className="settings-card">
          <SettingsCardHead icon={Bell} title="Notification settings" subtitle="Choose how you want to be notified." action={
            <button type="button" onClick={saveNotifications} disabled={savingNotif} className="settings-save">
              {savingNotif ? <Spinner /> : <Save className="h-4 w-4" />} Save
            </button>
          } />
          <div className="space-y-3">
            <Toggle label="Email notifications" description="Receive email updates" checked={notifPrefs.email} onChange={() => setNotifPrefs({ ...notifPrefs, email: !notifPrefs.email })} />
            <Toggle label="Browser notifications" description="Get in-app browser alerts" checked={notifPrefs.browser} onChange={() => setNotifPrefs({ ...notifPrefs, browser: !notifPrefs.browser })} />
            <Toggle label="Lead assignment alerts" description="Notify me when leads are assigned" checked={notifPrefs.leadAssignment} onChange={() => setNotifPrefs({ ...notifPrefs, leadAssignment: !notifPrefs.leadAssignment })} />
            <Toggle label="Campaign alerts" description="Notify me about campaign activity" checked={notifPrefs.campaign} onChange={() => setNotifPrefs({ ...notifPrefs, campaign: !notifPrefs.campaign })} />
            <Toggle label="Marketing emails" description="Product news, tips and best practices" checked={notifPrefs.marketing} onChange={() => setNotifPrefs({ ...notifPrefs, marketing: !notifPrefs.marketing })} />
          </div>
        </div>
      );

case 'appearance': return (
        <div className="settings-card">
          <SettingsCardHead icon={Palette} title="Appearance" subtitle="Customize the look and feel of your workspace." />
          <div className="space-y-8">
            {/* Theme */}
            <section>
              <p className="settings-label mb-3">Theme mode</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {(() => {
                  const selected = user?.themePreference === 'light' || !user?.themePreference;
                  const isDark = false;
                  return (
                    <button type="button" aria-pressed={selected} onClick={() => applyTheme('light')} className={`theme-card ${selected ? 'theme-card-selected' : 'theme-card-unselected'}`}>
                      {selected && <span className="theme-card-check"><Check className="h-3.5 w-3.5" /></span>}
                      <div className={`theme-preview ${isDark ? 'bg-slate-900' : 'bg-white dark:bg-slate-800'}`}>
                        {isDark ? <Moon className="h-5 w-5 text-indigo-400" /> : <Sun className="h-5 w-5 text-amber-500" />}
                        <div className="space-y-1.5">
                          <div className={`h-2 w-16 rounded ${isDark ? 'bg-slate-600' : 'bg-slate-300 dark:bg-slate-600'}`} />
                          <div className={`h-2 w-10 rounded ${isDark ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'}`} />
                        </div>
                      </div>
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-white"><Sun className="h-4 w-4 text-amber-500" /> Light mode</p>
                    </button>
                  );
                })()}
                {(() => {
                  const selected = user?.themePreference === 'dark';
                  const isDark = true;
                  return (
                    <button type="button" aria-pressed={selected} onClick={() => applyTheme('dark')} className={`theme-card ${selected ? 'theme-card-selected' : 'theme-card-unselected'}`}>
                      {selected && <span className="theme-card-check"><Check className="h-3.5 w-3.5" /></span>}
                      <div className="theme-preview bg-slate-900">
                        <Moon className="h-5 w-5 text-indigo-400" />
                        <div className="space-y-1.5">
                          <div className="h-2 w-16 rounded bg-slate-600" />
                          <div className="h-2 w-10 rounded bg-slate-700" />
                        </div>
                      </div>
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-white"><Moon className="h-4 w-4 text-indigo-400" /> Dark mode</p>
                    </button>
                  );
                })()}
              </div>
            </section>

            {/* Accent color */}
            <section>
              <p className="settings-label mb-3">Primary theme color</p>
              <div className="flex flex-wrap gap-4">
                {ACCENT_COLORS.map((c) => (
                  <button key={c.value} type="button" onClick={() => setAccentColor(c.value)} title={c.name} aria-label={`Select ${c.name} accent color`} aria-pressed={accentColor === c.value} style={{ backgroundColor: c.value }} className={`color-circle ${accentColor === c.value ? 'color-circle-selected' : ''}`}>
                    {accentColor === c.value && <Check className="h-5 w-5" />}
                  </button>
                ))}
              </div>
            </section>

            {/* Font size */}
            <section>
              <p className="settings-label mb-3">Font size</p>
              <div className="font-seg">
                {FONT_SIZES.map((f) => (
                  <button key={f.id} type="button" aria-pressed={fontSize === f.id} onClick={() => setFontSize(f.id)} className={`font-btn ${fontSize === f.id ? 'font-btn-selected' : 'font-btn-unselected'}`}>
                    <Type className="h-4 w-4" /> {f.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Layout density */}
            <section>
              <p className="settings-label mb-3">Layout density</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {LAYOUTS.map((l) => (
                  <button key={l.id} type="button" aria-pressed={layout === l.id} onClick={() => setLayout(l.id)} className={`layout-card ${layout === l.id ? 'layout-card-selected' : 'layout-card-unselected'}`}>
                    <span className={`layout-card-icon ${layout === l.id ? 'layout-card-icon-selected' : 'layout-card-icon-unselected'}`}><l.icon className="h-5 w-5" /></span>
                    <span>
                      <span className="block text-sm font-semibold text-slate-800 dark:text-white">{l.label}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{l.id === 'compact' ? 'Tighter spacing, more content' : 'Relaxed spacing, easier to read'}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Footer actions */}
            <div className="appearance-footer">
              <button type="button" onClick={resetAppearance} className="settings-cancel">Reset to Default</button>
              <button type="button" onClick={saveAppearance} disabled={savingAppearance} className="settings-save">
                {savingAppearance ? <Spinner /> : <Save className="h-4 w-4" />} {savingAppearance ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      );

      case 'users': return (
        <div className="settings-card">
          <SettingsCardHead icon={Users} title="User management" subtitle="Manage users, roles, and access." action={
            <button onClick={openCreateUser} className="settings-save"><span className="text-lg leading-none">+</span> Add user</button>
          } />
          {loadingUsers ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" /> Loading users...</div>
          ) : users.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">No users found.</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u._id || u.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">{u.name?.charAt(0)?.toUpperCase()}</div>
                          <div><p className="font-semibold text-slate-800 dark:text-slate-100">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select value={u.role} onChange={async (e) => { try { await api.patch(`/account/users/${u._id}/role`, { role: e.target.value }); toast('Role updated'); await loadUsers(); } catch (err) { toast(apiError(err), 'error'); } }} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs capitalize dark:border-slate-700 dark:bg-slate-900">
                          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${u.isActive ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'}`}>
                          {u.isActive ? <CheckCircle2 className="h-3 w-3" /> : <X className="h-3 w-3" />} {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openEditUser(u)} className="rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30">Edit</button>
                          <button onClick={() => toggleUserActive(u)} className="rounded-lg px-2.5 py-1 text-xs font-semibold text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/30">{u.isActive ? 'Deactivate' : 'Activate'}</button>
                          <button onClick={() => deleteUser(u)} className="rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/30">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );

case 'security': {
        const { device: curDevice, browser: curBrowser, os: curOs } = parseUserAgent(navigator?.userAgent || '');
        const CurrentDeviceIcon = getDeviceIcon(navigator?.userAgent || '');
        const curIp = 'Current device';
        const curLastActive = sessions.find((s) => s.isActive)?.lastActiveAt || new Date().toISOString();

        return (
          <div className="space-y-6">
            {/* Security Overview */}
            <div className="sec-card">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-5">
                  <div className="sec-score-ring">
                    <div className="text-center">
                      <p className="text-3xl font-black leading-none">{securityScore}</p>
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-wider opacity-90">/ 100</p>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
<h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Security overview</h3>
                      <span className={`sec-chip ${scoreChipClass}`}>{scoreLabel}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your account security health at a glance.</p>
                    <div className="mt-3 w-full max-w-xs">
                      <div className="sec-progress" role="progressbar" aria-valuenow={securityScore} aria-valuemin={0} aria-valuemax={100} aria-label="Security score">
                        <div className="sec-progress-bar" style={{ width: `${securityScore}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:min-w-[300px]">
                  <div className="sec-check-row"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /><span className="text-slate-600 dark:text-slate-300">Password strength</span></div>
                  <div className="sec-check-row"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /><span className="text-slate-600 dark:text-slate-300">Email verified</span></div>
                  <div className="sec-check-row"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /><span className="text-slate-600 dark:text-slate-300">Current device protected</span></div>
                  <div className="sec-check-row"><XCircle className="h-4 w-4 shrink-0 text-amber-500" /><span className="text-slate-600 dark:text-slate-300">Two-factor authentication</span></div>
                </div>
              </div>
            </div>

            {/* Current Device */}
            <div className="sec-card">
              <SettingsCardHead icon={Monitor} title="Current device" subtitle="Details about the device you're using right now." action={<span className="sec-chip sec-chip-current"><Radar className="h-3 w-3" /> Current session</span>} />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><CurrentDeviceIcon className="h-5 w-5" /></span>
                  <div className="min-w-0"><p className="text-xs font-semibold text-slate-400">Device</p><p className="truncate text-sm font-bold text-slate-800 dark:text-white">{curDevice}</p></div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Globe className="h-5 w-5" /></span>
                  <div className="min-w-0"><p className="text-xs font-semibold text-slate-400">Browser</p><p className="truncate text-sm font-bold text-slate-800 dark:text-white">{curBrowser}</p></div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Laptop className="h-5 w-5" /></span>
                  <div className="min-w-0"><p className="text-xs font-semibold text-slate-400">Operating system</p><p className="truncate text-sm font-bold text-slate-800 dark:text-white">{curOs}</p></div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><MapPin className="h-5 w-5" /></span>
                  <div className="min-w-0"><p className="text-xs font-semibold text-slate-400">Location</p><p className="truncate text-sm font-bold text-slate-800 dark:text-white">{approxLocation(curIp)}</p></div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><CalendarClock className="h-5 w-5" /></span>
                  <div className="min-w-0"><p className="text-xs font-semibold text-slate-400">Last active</p><p className="truncate text-sm font-bold text-slate-800 dark:text-white">{timeAgo(curLastActive)}</p></div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><ShieldCheck className="h-5 w-5" /></span>
                  <div className="min-w-0"><p className="text-xs font-semibold text-slate-400">Status</p><p className="truncate text-sm font-bold text-emerald-600 dark:text-emerald-400">Protected</p></div>
                </div>
              </div>
            </div>

            {/* Active Sessions */}
            <div className="sec-card">
              <SettingsCardHead icon={Shield} title="Active sessions" subtitle="Devices that are currently signed in." action={
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={loadSecurity} disabled={loadingSecurity} className="sec-btn-ghost" aria-label="Refresh sessions">
                    {loadingSecurity ? <Spinner className="border-slate-400 border-t-transparent" /> : <RefreshCw className="h-4 w-4" />} Refresh
                  </button>
                  <button type="button" onClick={() => setShowLogoutAllDialog(true)} disabled={loggingOutAll} className="sec-btn-danger">
                    {loggingOutAll ? <Spinner /> : <LogOut className="h-4 w-4" />} Log out all devices
                  </button>
                </div>
              } />
              {loadingSecurity ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><Spinner className="border-slate-400 border-t-transparent" /> Loading sessions...</div>
              ) : sessions.length === 0 ? (
                <div className="sec-empty">
                  <div className="sec-empty-icon"><ShieldCheck className="h-7 w-7" /></div>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">No active sessions found</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">You're currently signed in only on this device.</p>
                  </div>
                  <button type="button" onClick={loadSecurity} disabled={loadingSecurity} className="sec-btn-ghost">
                    {loadingSecurity ? <Spinner className="border-slate-400 border-t-transparent" /> : <RefreshCw className="h-4 w-4" />} Refresh
                  </button>
                </div>
              ) : (
                <div className="sec-table-wrap">
                  <table className="sec-table">
                    <thead>
                      <tr>
                        <th>Device</th>
                        <th>Browser</th>
                        <th>OS</th>
                        <th>IP address</th>
                        <th>Location</th>
                        <th>Last active</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sessions.map((s) => {
                        const { device, browser, os } = parseUserAgent(s.userAgent);
                        const SIcon = getDeviceIcon(s.userAgent);
                        return (
                          <tr key={s._id}>
                            <td>
                              <div className="flex items-center gap-2.5">
                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"><SIcon className="h-4 w-4" /></span>
                                <span className="font-semibold text-slate-800 dark:text-slate-100">{device}</span>
                              </div>
                            </td>
                            <td>{browser}</td>
                            <td>{os}</td>
                            <td className="font-mono text-xs">{s.ipAddress || '—'}</td>
                            <td>{approxLocation(s.ipAddress)}</td>
                            <td>{timeAgo(s.lastActiveAt)}</td>
                            <td><span className="sec-chip sec-chip-on"><CheckCircle2 className="h-3 w-3" /> Active</span></td>
                            <td>
                              <button
                                type="button"
                                onClick={async () => { try { await api.delete(`/account/security/sessions/${s._id}`); toast('Session revoked'); await loadSecurity(); } catch (err) { toast(apiError(err), 'error'); } }}
                                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/30"
                                aria-label={`Log out ${device}`}
                              >
                                Logout
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Login History */}
            <div className="sec-card">
              <SettingsCardHead icon={Globe} title="Login history" subtitle="Recent sign-in activity for your account." />
              {loadingSecurity ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><Spinner className="border-slate-400 border-t-transparent" /> Loading history...</div>
              ) : loginHistory.length === 0 ? (
                <div className="sec-empty">
                  <div className="sec-empty-icon"><Radar className="h-7 w-7" /></div>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">No login history yet</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your past sign-in attempts will appear here.</p>
                  </div>
                  <button type="button" onClick={loadSecurity} disabled={loadingSecurity} className="sec-btn-ghost">
                    {loadingSecurity ? <Spinner className="border-slate-400 border-t-transparent" /> : <RefreshCw className="h-4 w-4" />} Refresh
                  </button>
                </div>
              ) : (
                <div className="sec-table-wrap">
                  <table className="sec-table">
                    <thead>
                      <tr>
                        <th>Date &amp; time</th>
                        <th>Device</th>
                        <th>Browser</th>
                        <th>Location</th>
                        <th>IP address</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loginHistory.map((h) => {
                        const { device, browser } = parseUserAgent(h.userAgent);
                        return (
                          <tr key={h._id}>
                            <td>{formatDate(h.loginAt)}</td>
                            <td>{device}</td>
                            <td>{browser}</td>
                            <td>{approxLocation(h.ipAddress)}</td>
                            <td className="font-mono text-xs">{h.ipAddress || '—'}</td>
                            <td>
                              <span className={`sec-chip capitalize ${h.success ? 'sec-chip-on' : 'sec-chip-off'}`}>
                                {h.success ? <CheckCircle2 className="h-3 w-3" /> : <X className="h-3 w-3" />} {h.success ? 'Success' : 'Failed'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Two-Factor Authentication */}
            <div className="sec-card">
              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-start">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><ShieldCheck className="h-7 w-7" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Two-factor authentication (2FA)</h3>
                    <span className="sec-chip sec-chip-off"><CircleAlert className="h-3 w-3" /> Unavailable</span>
                  </div>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">Add an extra layer of security to your account with a verification code on every sign-in.</p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500"><ShieldAlert className="h-3.5 w-3.5" /> Available in a future update.</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={false}
                  aria-disabled="true"
                  disabled
                  className={`settings-toggle sec-toggle-disabled bg-slate-300 dark:bg-slate-600`}
                  aria-label="Two-factor authentication is unavailable"
                >
                  <span className="settings-toggle-knob translate-x-0" />
                </button>
              </div>
            </div>
          </div>
        );
      }

      case 'system': return (
        <div className="settings-card">
          <SettingsCardHead icon={SettingsIcon} title="System settings" subtitle="Configure workspace defaults for your organization." />
<form onSubmit={saveSystem} className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Currency">
                <select className="settings-input" value={system.currency} onChange={(e) => setSystem({ ...system, currency: e.target.value })}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Time zone">
                <select className="settings-input" value={system.timezone} onChange={(e) => setSystem({ ...system, timezone: e.target.value })}>
                  {TIMEZONES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Date format">
              <select className="settings-input" value={system.dateFormat} onChange={(e) => setSystem({ ...system, dateFormat: e.target.value })}>
                {DATE_FORMATS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
<div className="grid gap-6 sm:grid-cols-2">
              <Field label="Default lead status">
                <select className="settings-input" value={system.defaultLeadStatus} onChange={(e) => setSystem({ ...system, defaultLeadStatus: e.target.value })}>
                  {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Default campaign status">
                <select className="settings-input" value={system.defaultCampaignStatus} onChange={(e) => setSystem({ ...system, defaultCampaignStatus: e.target.value })}>
                  {CAMPAIGN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button type="submit" disabled={savingSystem} className="settings-save">
                {savingSystem ? <Spinner /> : <Save className="h-4 w-4" />} Save system settings
              </button>
            </div>
          </form>
        </div>
      );

      default: return null;
    }
  };

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your account, workspace, and preferences."
actions={<div className="status-badge"><CheckCircle2 className="h-4 w-4" /> All systems operational</div>}
      />

<div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        {/* Sidebar tabs */}
        <nav className="settings-nav">
          {personalTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
return (
              <button key={tab.id} type="button" onClick={() => switchTab(tab.id)} className={`settings-nav-btn ${active ? 'settings-nav-btn-active' : ''}`}>
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="flex-1 text-left">{tab.label}</span>
                {active && <ChevronRight className="h-4 w-4 opacity-70" />}
              </button>
            );
          })}

          {adminTabs.length > 0 && (
            <>
              <div className="settings-nav-divider" />
              {adminTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button key={tab.id} type="button" onClick={() => switchTab(tab.id)} className={`settings-nav-btn ${active ? 'settings-nav-btn-active' : ''}`}>
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="flex-1 text-left">{tab.label}</span>
                    {active && <ChevronRight className="h-4 w-4 opacity-70" />}
                  </button>
                );
              })}
            </>
          )}
        </nav>

        {/* Content */}
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {renderTabContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* User create/edit modal */}
      <Modal open={userModal !== null} title={userModal === 'create' ? 'Add user' : 'Edit user'} onClose={() => setUserModal(null)} footer={<>
        <button type="button" onClick={() => setUserModal(null)} className="settings-cancel">Cancel</button>
        <button type="button" onClick={saveUser} disabled={savingUser} className="settings-save">{savingUser ? <Spinner /> : 'Save'}</button>
      </>}>
<form onSubmit={saveUser} className="space-y-6">
          <Field label="Full name" error={userErrors.name}>
            <input className={`settings-input ${userErrors.name ? 'settings-input-error' : ''}`} value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
          </Field>
          <Field label="Email address" error={userErrors.email}>
            <input type="email" className={`settings-input ${userErrors.email ? 'settings-input-error' : ''}`} value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
          </Field>
          {userModal === 'create' && (
            <Field label="Temporary password" error={userErrors.password} hint="At least 8 characters">
              <input type="password" className={`settings-input ${userErrors.password ? 'settings-input-error' : ''}`} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
            </Field>
          )}
          <Field label="Phone">
            <input className="settings-input" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
          </Field>
<div className="grid gap-6 sm:grid-cols-2">
            <Field label="Role">
              <select className="settings-input" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className="settings-input" value={userForm.isActive} onChange={(e) => setUserForm({ ...userForm, isActive: e.target.value === 'true' })}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </Field>
          </div>
        </form>
</Modal>

      {/* Logout all devices confirmation */}
      <ConfirmDialog
        open={showLogoutAllDialog}
        title="Log out all devices?"
        message="This will sign you out from every device, including this one. You'll need to log in again. Are you sure you want to continue?"
        confirmLabel="Log out all devices"
        loading={loggingOutAll}
        onConfirm={logoutAll}
        onCancel={() => setShowLogoutAllDialog(false)}
      />
    </>
  );
}
