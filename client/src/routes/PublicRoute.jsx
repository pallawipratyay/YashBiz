import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { dashboardForRole } from '../lib/roles';

export default function PublicRoute() {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Loading...</div>;
  return isAuthenticated ? <Navigate to={dashboardForRole(user?.role)} replace /> : <Outlet />;
}
