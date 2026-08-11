import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthInput from '../../components/auth/AuthInput';
import api, { apiError } from '../../lib/api';
import AuthCard from './AuthCard';
import { CheckCircle2 } from 'lucide-react';

export default function SetupAdminPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [checking, setChecking] = useState(true);
  const [adminExists, setAdminExists] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/auth/admin-exists')
      .then(({ data }) => setAdminExists(data.exists))
      .catch((error) => setServerError(apiError(error)))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (success && countdown > 0) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
    if (success && countdown === 0) {
      navigate('/login', { replace: true, state: { adminCreated: true } });
    }
  }, [success, countdown, navigate]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter the administrator’s full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    setServerError('');
    if (Object.keys(next).length) return;
    setLoading(true);
    try {
      await api.post('/auth/setup-admin', { name: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password, confirmPassword: form.confirmPassword });
      setSuccess(true);
    } catch (error) {
      const message = apiError(error);
      setServerError(message);
      if (error.response?.status === 409) setAdminExists(true);
    } finally { setLoading(false); }
  };

  if (success) {
    return (
      <AuthCard centered title="Admin account created" subtitle="Your administrator account has been set up successfully.">
        <div className="mt-7 flex flex-col items-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={32} strokeWidth={2.5} />
          </div>
          <p className="mt-5 text-center text-sm leading-6 text-slate-600">
            You can now sign in with your admin credentials.
          </p>
          <p className="mt-2 text-center text-xs font-semibold text-slate-400">
            Redirecting to login in {countdown} second{countdown !== 1 ? 's' : ''}…
          </p>
          <Link to="/login" className="mt-6 w-full rounded-xl bg-blue-700 py-3 text-center text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800">
            Go to Login
          </Link>
        </div>
      </AuthCard>
    );
  }

  if (checking) return <AuthCard centered title="Set up administrator" subtitle="Checking workspace setup…"><p className="mt-7 text-sm text-slate-500">Please wait.</p></AuthCard>;
  if (adminExists) return <AuthCard centered title="Administrator already configured" subtitle="Admin account already exists. Please login."><Link to="/login" className="mt-7 block w-full rounded-xl bg-blue-700 py-3 text-center text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800">Go to Login</Link></AuthCard>;

  return <AuthCard centered title="Set up administrator" subtitle="Create the first administrator account for this YashBiz Marketing workspace."><form onSubmit={submit} className="mt-7 space-y-4"><AuthInput label="Admin Full Name" placeholder="Administrator name" value={form.name} onChange={update('name')} error={errors.name} /><AuthInput label="Admin Email" type="email" placeholder="admin@company.com" value={form.email} onChange={update('email')} error={errors.email} /><AuthInput label="Password" type="password" placeholder="At least 8 characters" value={form.password} onChange={update('password')} error={errors.password} /><AuthInput label="Confirm Password" type="password" placeholder="Repeat your password" value={form.confirmPassword} onChange={update('confirmPassword')} error={errors.confirmPassword} />{serverError && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{serverError}</p>}<button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Creating admin account…' : 'Create Admin Account'}</button></form></AuthCard>;
}
