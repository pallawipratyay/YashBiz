import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthInput from '../../components/auth/AuthInput';
import { useAuth } from '../../contexts/AuthContext';
import api, { apiError } from '../../lib/api';
import AuthCard from './AuthCard';
import { dashboardForRole } from '../../lib/roles';
import { CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [adminExists, setAdminExists] = useState(true);
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const showAdminCreated = location.state?.adminCreated === true;

  useEffect(() => {
    api.get('/auth/admin-exists').then(({ data }) => setAdminExists(data.exists)).catch(() => {});
  }, []);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: field === 'remember' ? event.target.checked : event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Enter your password.';

    setErrors(next);
    setServerError('');
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email: form.email.trim().toLowerCase(), password: form.password });
      authenticate(data);
      navigate(dashboardForRole(data.data.user.role), { replace: true });
    } catch (error) {
      setServerError(apiError(error));
    } finally {
      setLoading(false);
    }
  };

  return <AuthCard title="Welcome back" subtitle="Sign in to manage your marketing workspace." footer={<>New to YashBiz? <Link to="/register" className="font-bold text-blue-700 hover:underline">Create an account</Link>{!adminExists && <> · <Link to="/setup-admin" className="font-bold text-blue-700 hover:underline">Create Admin Account</Link></>}</>}><form onSubmit={handleSubmit} className="mt-7 space-y-5">{showAdminCreated && <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /><div><p className="text-sm font-bold text-emerald-800">Admin account created</p><p className="mt-0.5 text-xs leading-5 text-emerald-700">Your workspace is ready. Sign in with the administrator credentials you just created.</p></div></div>}<AuthInput label="Work email" type="email" placeholder="you@company.com" value={form.email} onChange={update('email')} error={errors.email} /><AuthInput label="Password" type="password" placeholder="Enter your password" value={form.password} onChange={update('password')} error={errors.password} /><div className="flex items-center justify-between"><label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.remember} onChange={update('remember')} className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600" />Remember me</label><Link to="/forgot-password" className="text-sm font-bold text-blue-700 hover:underline">Forgot password?</Link></div>{serverError && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{serverError}</p>}<button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Signing in...' : 'Sign in'}</button></form></AuthCard>;
}
