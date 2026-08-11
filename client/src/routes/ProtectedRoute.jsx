import { Navigate, Outlet } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Loading workspace...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <AppShell><Outlet /></AppShell>;
}
