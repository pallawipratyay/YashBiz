import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function AuthInput({ label, error, type = 'text', ...props }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  return <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span><span className="relative block"><input {...props} type={isPassword && visible ? 'text' : type} className={`w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100 ${error ? 'border-rose-400' : 'border-slate-200'}`} />{isPassword && <button type="button" onClick={() => setVisible((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-700" aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>}</span>{error && <span className="mt-1.5 block text-xs font-medium text-rose-600">{error}</span>}</label>;
}
