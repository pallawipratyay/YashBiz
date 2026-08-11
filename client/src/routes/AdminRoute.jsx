// ============================================================
//  YashBiz Marketing - AdminRoute
//  Role-guard wrapper for admin-only pages.
//  Redirects non-admin users (e.g. normal "user" role) back to
//  the dashboard so they cannot access admin-only modules such
//  as Employee Management.
// ============================================================
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Loading workspace...</div>;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
