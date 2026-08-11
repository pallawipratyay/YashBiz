const Employee = require('../models/Employee');
const {
  canAccessEmployee,
  checkInEmployee,
  checkOutEmployee,
  createEmployee: createEmployeeRecord,
  createPerformanceReview: createPerformanceReviewRecord,
  createSalaryPayment: createSalaryPaymentRecord,
  deleteEmployee: deleteEmployeeRecord,
  ensureEmployee,
  getAssignableEmployees,
  getAttendanceForEmployee,
  getEmployeeProfile,
  getMonthlyAttendanceReport,
  getPerformanceReviews,
  getSalaryPayments,
  listEmployees,
  toggleEmployeeStatus: toggleEmployeeStatusRecord,
  updateEmployee: updateEmployeeRecord,
  upsertAttendance,
} = require('../services/employeeService');
const { createError } = require('../utils/errorHelper');
const { syncEmployeesFromUsers: runSync } = require('../utils/syncEmployees');

const requireEmployeeAccess = async (req, res, next) => {
  try {
    const employee = await ensureEmployee(req.params.id);
    const allowed = await canAccessEmployee(req.user, employee);
    if (!allowed) return next(createError(403, 'You do not have access to this employee record'));
    req.employeeRecord = employee;
    next();
  } catch (error) {
    next(error);
  }
};

const syncEmployeesFromUsers = async (req, res, next) => {
  try {
    const result = await runSync();
    res.status(200).json({
      status: 'success',
      message: 'Employee sync completed successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getEmployees = async (req, res, next) => {
  try {
    const data = await listEmployees(req.query);
    res.status(200).json({ status: 'success', message: 'Employees retrieved successfully', data });
  } catch (error) {
    next(error);
  }
};

const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await ensureEmployee(req.params.id);
    const allowed = await canAccessEmployee(req.user, employee);
    if (!allowed) return next(createError(403, 'You do not have access to this employee record'));
    res.status(200).json({ status: 'success', message: 'Employee retrieved successfully', data: { employee } });
  } catch (error) {
    next(error);
  }
};

const getCurrentEmployeeProfile = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) return next(createError(404, 'No employee profile is linked to this account'));
    const profile = await getEmployeeProfile(employee._id);
    res.status(200).json({ status: 'success', message: 'Employee profile retrieved successfully', data: profile });
  } catch (error) {
    next(error);
  }
};

const getEmployeeProfileById = async (req, res, next) => {
  try {
    const employee = await ensureEmployee(req.params.id);
    const allowed = await canAccessEmployee(req.user, employee);
    if (!allowed) return next(createError(403, 'You do not have access to this employee record'));
    const profile = await getEmployeeProfile(req.params.id);
    res.status(200).json({ status: 'success', message: 'Employee profile retrieved successfully', data: profile });
  } catch (error) {
    next(error);
  }
};

const createEmployee = async (req, res, next) => {
  try {
    const employee = await createEmployeeRecord(req.body);
    res.status(201).json({ status: 'success', message: 'Employee created successfully', data: { employee } });
  } catch (error) {
    next(error);
  }
};

const updateEmployee = async (req, res, next) => {
  try {
    const employee = await updateEmployeeRecord(req.params.id, req.body);
    res.status(200).json({ status: 'success', message: 'Employee updated successfully', data: { employee } });
  } catch (error) {
    next(error);
  }
};

const toggleEmployeeStatus = async (req, res, next) => {
  try {
    const employee = await toggleEmployeeStatusRecord(req.params.id, req.body.isActive);
    res.status(200).json({
      status: 'success',
      message: employee.isActive ? 'Employee activated successfully' : 'Employee deactivated successfully',
      data: { employee },
    });
  } catch (error) {
    next(error);
  }
};

const deleteEmployee = async (req, res, next) => {
  try {
    await deleteEmployeeRecord(req.params.id);
    res.status(200).json({ status: 'success', message: 'Employee deleted successfully', data: {} });
  } catch (error) {
    next(error);
  }
};

const getAssignableEmployeeList = async (req, res, next) => {
  try {
    const employees = await getAssignableEmployees();
    res.status(200).json({ status: 'success', message: 'Assignable employees retrieved successfully', data: { employees } });
  } catch (error) {
    next(error);
  }
};

const recordAttendance = async (req, res, next) => {
  try {
    const attendance = await upsertAttendance(req.params.id, req.body, req.user._id);
    res.status(200).json({ status: 'success', message: 'Attendance recorded successfully', data: { attendance } });
  } catch (error) {
    next(error);
  }
};

const employeeCheckIn = async (req, res, next) => {
  try {
    const attendance = await checkInEmployee(req.params.id, req.user._id);
    res.status(200).json({ status: 'success', message: 'Check-in recorded successfully', data: { attendance } });
  } catch (error) {
    next(error);
  }
};

const employeeCheckOut = async (req, res, next) => {
  try {
    const attendance = await checkOutEmployee(req.params.id, req.user._id);
    res.status(200).json({ status: 'success', message: 'Check-out recorded successfully', data: { attendance } });
  } catch (error) {
    next(error);
  }
};

const getAttendance = async (req, res, next) => {
  try {
    const attendance = await getAttendanceForEmployee(req.params.id, req.query.date);
    res.status(200).json({ status: 'success', message: 'Attendance retrieved successfully', data: { attendance } });
  } catch (error) {
    next(error);
  }
};

const getMonthlyAttendance = async (req, res, next) => {
  try {
    const report = await getMonthlyAttendanceReport(req.params.id, req.query.month);
    res.status(200).json({ status: 'success', message: 'Monthly attendance report retrieved successfully', data: report });
  } catch (error) {
    next(error);
  }
};

const createSalaryPayment = async (req, res, next) => {
  try {
    const payment = await createSalaryPaymentRecord(req.params.id, req.body, req.user._id);
    res.status(201).json({ status: 'success', message: 'Salary payment created successfully', data: { payment } });
  } catch (error) {
    next(error);
  }
};

const getSalaryPaymentsForEmployee = async (req, res, next) => {
  try {
    const payments = await getSalaryPayments(req.params.id);
    res.status(200).json({ status: 'success', message: 'Salary payments retrieved successfully', data: { payments } });
  } catch (error) {
    next(error);
  }
};

const createPerformanceReview = async (req, res, next) => {
  try {
    const review = await createPerformanceReviewRecord(req.params.id, req.body, req.user._id);
    res.status(201).json({ status: 'success', message: 'Performance review created successfully', data: { review } });
  } catch (error) {
    next(error);
  }
};

const getPerformanceReviewsForEmployee = async (req, res, next) => {
  try {
    const reviews = await getPerformanceReviews(req.params.id);
    res.status(200).json({ status: 'success', message: 'Performance reviews retrieved successfully', data: { reviews } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
