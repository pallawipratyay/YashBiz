const ROLES = ['admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'];

const ROLE_LABELS = {
  admin: 'Admin', hr: 'HR', sales_manager: 'Sales Manager', sales_executive: 'Sales Executive',
  marketing_manager: 'Marketing Manager', accountant: 'Accountant', employee: 'Employee',
};

const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard', hr: '/hr/dashboard', sales_manager: '/sales/dashboard',
  sales_executive: '/sales-executive/dashboard', marketing_manager: '/marketing/dashboard',
  accountant: '/accounts/dashboard', employee: '/employee/dashboard',
};

module.exports = { ROLES, ROLE_LABELS, ROLE_DASHBOARDS };
