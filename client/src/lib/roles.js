export const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard', hr: '/hr/dashboard', sales_manager: '/sales/dashboard',
  sales_executive: '/sales-executive/dashboard', marketing_manager: '/marketing/dashboard',
  accountant: '/accounts/dashboard', employee: '/employee/dashboard',
};

export const dashboardForRole = (role) => ROLE_DASHBOARDS[role] || '/employee/dashboard';
