import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { dashboardForRole } from '../lib/roles';

export default function RoleDashboardRoute({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Loading workspace...</div>;
  return user?.role === role ? <Outlet /> : <Navigate to={dashboardForRole(user?.role)} replace />;
}
