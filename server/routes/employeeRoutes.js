const express = require('express');
const router = express.Router();
const {
  createEmployee,
  createPerformanceReview,
  createSalaryPayment,
  deleteEmployee,
  employeeCheckIn,
  employeeCheckOut,
  getAssignableEmployeeList,
  getAttendance,
  getCurrentEmployeeProfile,
  getEmployeeById,
  getEmployeeProfileById,
  getEmployees,
  getMonthlyAttendance,
  getPerformanceReviewsForEmployee,
  getSalaryPaymentsForEmployee,
  recordAttendance,
  requireEmployeeAccess,
  syncEmployeesFromUsers,
  toggleEmployeeStatus,
  updateEmployee,
} = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateAttendance,
  validateEmployee,
  validateEmployeeQuery,
  validatePerformanceReview,
  validateSalaryPayment,
} = require('../middleware/validationMiddleware');

router.use(protect);

router.get('/assignable', authorize('admin', 'hr', 'sales_manager', 'marketing_manager'), getAssignableEmployeeList);
router.get('/me/profile', authorize('admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'), getCurrentEmployeeProfile);
router.post('/sync', authorize('admin', 'hr'), syncEmployeesFromUsers);
router.route('/').get(authorize('admin', 'hr'), validateEmployeeQuery, getEmployees).post(authorize('admin', 'hr'), validateEmployee, createEmployee);

router.get('/:id/profile', authorize('admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'), requireEmployeeAccess, getEmployeeProfileById);
router.route('/:id/attendance').get(authorize('admin', 'hr', 'employee'), requireEmployeeAccess, getAttendance).post(authorize('admin', 'hr'), requireEmployeeAccess, validateAttendance, recordAttendance);
router.get('/:id/attendance/monthly', authorize('admin', 'hr', 'employee'), requireEmployeeAccess, getMonthlyAttendance);
router.post('/:id/attendance/check-in', authorize('admin', 'hr', 'employee'), requireEmployeeAccess, employeeCheckIn);
router.post('/:id/attendance/check-out', authorize('admin', 'hr', 'employee'), requireEmployeeAccess, employeeCheckOut);
router.route('/:id/salaries').get(authorize('admin', 'hr', 'accountant', 'employee'), requireEmployeeAccess, getSalaryPaymentsForEmployee).post(authorize('admin', 'hr', 'accountant'), requireEmployeeAccess, validateSalaryPayment, createSalaryPayment);
router.route('/:id/performance-reviews').get(authorize('admin', 'hr', 'employee'), requireEmployeeAccess, getPerformanceReviewsForEmployee).post(authorize('admin', 'hr'), requireEmployeeAccess, validatePerformanceReview, createPerformanceReview);
router.patch('/:id/status', authorize('admin', 'hr'), toggleEmployeeStatus);
router.route('/:id').get(authorize('admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'), getEmployeeById).put(authorize('admin', 'hr'), validateEmployee, updateEmployee).delete(authorize('admin', 'hr'), deleteEmployee);

module.exports = router;
