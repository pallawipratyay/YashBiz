import { Navigate, Route, Routes } from 'react-router-dom';
import AuditLogsPage from '../pages/AuditLogsPage';
import CampaignsPage from '../pages/CampaignsPage';
import CustomersPage from '../pages/CustomersPage';
import DashboardPage from '../pages/DashboardPage';
import EmployeesPage from '../pages/EmployeesPage';
import HomePage from '../pages/HomePage';
import LeadsPage from '../pages/LeadsPage';
import NotificationsPage from '../pages/NotificationsPage';
import ProfilePage from '../pages/ProfilePage';
import ReportsPage from '../pages/ReportsPage';
import RolesPage from '../pages/RolesPage';
import SettingsPage from '../pages/SettingsPage';
import UsersPage from '../pages/UsersPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import HelpCenterPage from '../pages/HelpCenterPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import SetupAdminPage from '../pages/auth/SetupAdminPage';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';
import AdminRoute from './AdminRoute';
import AllowRoles from './AllowRoles';
import RoleDashboardRoute from './RoleDashboardRoute';

export default function AppRoutes() {
  return <Routes>
    <Route path="/home" element={<HomePage />} />

    <Route element={<PublicRoute />}>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/setup-admin" element={<SetupAdminPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    </Route>

    <Route element={<ProtectedRoute />}>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />

      <Route element={<AdminRoute />}>
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/roles" element={<RolesPage />} />
        <Route path="/audit-logs" element={<AuditLogsPage />} />
      </Route>

      <Route element={<RoleDashboardRoute role="hr" />}>
        <Route path="/hr/dashboard" element={<DashboardPage />} />
      </Route>
      <Route element={<RoleDashboardRoute role="sales_manager" />}>
        <Route path="/sales/dashboard" element={<DashboardPage />} />
      </Route>
      <Route element={<RoleDashboardRoute role="sales_executive" />}>
        <Route path="/sales-executive/dashboard" element={<DashboardPage />} />
      </Route>
      <Route element={<RoleDashboardRoute role="marketing_manager" />}>
        <Route path="/marketing/dashboard" element={<DashboardPage />} />
      </Route>
      <Route element={<RoleDashboardRoute role="accountant" />}>
        <Route path="/accounts/dashboard" element={<DashboardPage />} />
      </Route>
      <Route element={<RoleDashboardRoute role="employee" />}>
        <Route path="/employee/dashboard" element={<DashboardPage />} />
      </Route>

      <Route element={<AllowRoles roles={['admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee']} />}>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route element={<AllowRoles roles={['admin', 'hr']} />}>
        <Route path="/employees" element={<EmployeesPage />} />
      </Route>

      <Route element={<AllowRoles roles={['admin', 'sales_manager', 'sales_executive', 'marketing_manager']} />}>
        <Route path="/leads" element={<LeadsPage />} />
        <Route path="/customers" element={<CustomersPage />} />
      </Route>

      <Route element={<AllowRoles roles={['admin', 'marketing_manager']} />}>
        <Route path="/campaigns" element={<CampaignsPage />} />
      </Route>

      <Route element={<AllowRoles roles={['admin', 'sales_manager', 'marketing_manager', 'accountant']} />}>
        <Route path="/reports" element={<ReportsPage />} />
      </Route>

      <Route element={<AllowRoles roles={['admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee']} />}>
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="/help-center" element={<HelpCenterPage />} />
    </Route>

    <Route path="*" element={<Navigate to="/home" replace />} />
  </Routes>;
}
