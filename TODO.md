# Employee Management Module

## Steps
- [x] 1. Update Employee model: add phone, address, userId fields
- [x] 2. Update Lead model: assignedTo ref -> Employee
- [x] 3. Update leadController: employee-based assignable employees + validation
- [x] 4. Update employeeController: phone/address/link userId/toggle status
- [x] 5. Update validationMiddleware: validateEmployee extended fields
- [x] 6. Update employeeRoutes: add PATCH /:id/status
- [x] 7. Update dashboardController: active/inactive employee counts
- [x] 8. Update syncEmployees util: add manager + userId linkage
- [x] 9. Sidebar: add Employees menu (admin only)
- [x] 10. Create AdminRoute.jsx role-guard
- [x] 11. Update AppRoutes: wrap /employees with AdminRoute
- [x] 12. Rebuild EmployeesPage.jsx (full CRUD)
- [x] 13. Create EmployeeForm.jsx
- [x] 14. Create EmployeeTable.jsx
- [x] 15. Update DashboardPage: show employee stats
- [x] 16. Create server/scripts/verifyEmployeeModule.js E2E test
- [ ] 17. Run tests and verify end-to-end
