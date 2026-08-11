import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthInput from '../../components/auth/AuthInput';
import { useAuth } from '../../contexts/AuthContext';
import api, { apiError } from '../../lib/api';
import AuthCard from './AuthCard';
import { dashboardForRole } from '../../lib/roles';

const accountTypes = [
  ['employee', 'Employee'], ['hr', 'HR'], ['sales_manager', 'Sales Manager'],
  ['sales_executive', 'Sales Executive'], ['marketing_manager', 'Marketing Manager'], ['accountant', 'Accountant'],
];

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', role: 'employee', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const { authenticate } = useAuth();
  const navigate = useNavigate();

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    setServerError('');
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        name: form.name.trim(), email: form.email.trim().toLowerCase(), role: form.role,
        password: form.password, confirmPassword: form.confirmPassword,
      });
      authenticate(data);
      navigate(dashboardForRole(data.data.user.role), { replace: true });
    } catch (error) {
      setServerError(apiError(error));
    } finally {
      setLoading(false);
    }
  };

  return <AuthCard centered title="Create your account" subtitle="Start organizing your sales and marketing work in one place." footer={<>Already have an account? <Link to="/login" className="font-bold text-blue-700 hover:underline">Sign in</Link></>}>
    <form onSubmit={handleSubmit} className="mt-7 space-y-4">
      <AuthInput label="Full name" placeholder="Your name" value={form.name} onChange={update('name')} error={errors.name} />
      <AuthInput label="Work email" type="email" placeholder="you@company.com" value={form.email} onChange={update('email')} error={errors.email} />
      <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Account Type</span><select value={form.role} onChange={update('role')} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100">{accountTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <AuthInput label="Password" type="password" placeholder="At least 8 characters" value={form.password} onChange={update('password')} error={errors.password} />
      <AuthInput label="Confirm password" type="password" placeholder="Repeat your password" value={form.confirmPassword} onChange={update('confirmPassword')} error={errors.confirmPassword} />
      <p className="text-xs leading-5 text-slate-500">By creating an account, you agree to YashBiz Marketing’s Terms and Privacy Policy.</p>
      {serverError && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{serverError}</p>}
      <button type="submit" disabled={loading} className="w-full cursor-pointer rounded-xl bg-blue-700 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Creating account...' : 'Create account'}</button>
    </form>
  </AuthCard>;
}
