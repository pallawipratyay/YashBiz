const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const User = require('../models/User');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const Task = require('../models/Task');
const Attendance = require('../models/Attendance');
const Salary = require('../models/Salary');
const PerformanceReview = require('../models/PerformanceReview');
const { createError } = require('../utils/errorHelper');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const employeeRoleMap = {
  admin: 'admin',
  hr: 'hr',
  sales_manager: 'sales_manager',
  sales_executive: 'sales_executive',
  marketing_manager: 'marketing_manager',
  accountant: 'accountant',
  employee: 'employee',
};

const parsePagination = (query = {}) => {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 10, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

const getMonthRange = (month) => {
  const now = month ? new Date(`${month}-01T00:00:00.000Z`) : new Date();
  if (Number.isNaN(now.getTime())) return null;
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start, end };
};

const getDayRange = (value) => {
  const date = value ? new Date(`${value}T00:00:00.000Z`) : new Date();
  date.setUTCHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start: date, end };
};

const normalizeEmployeePayload = (payload = {}) => {
  const emergencyContact = payload.emergencyContact && typeof payload.emergencyContact === 'object'
    ? {
        name: String(payload.emergencyContact.name || '').trim(),
        phone: String(payload.emergencyContact.phone || '').trim(),
        relation: String(payload.emergencyContact.relation || '').trim(),
      }
    : undefined;

  return {
    profilePhoto: payload.profilePhoto !== undefined ? String(payload.profilePhoto || '').trim() : undefined,
    name: payload.name !== undefined ? String(payload.name).trim() : undefined,
    email: payload.email !== undefined ? String(payload.email).trim().toLowerCase() : undefined,
    phone: payload.phone !== undefined ? String(payload.phone || '').trim() : undefined,
    gender: payload.gender,
    dateOfBirth: payload.dateOfBirth || null,
    address: payload.address !== undefined ? String(payload.address || '').trim() : undefined,
    department: payload.department !== undefined ? String(payload.department || '').trim() : undefined,
    position: payload.position !== undefined ? String(payload.position || '').trim() : undefined,
    role: payload.role !== undefined ? employeeRoleMap[payload.role] || payload.role : undefined,
    salary: payload.salary !== undefined ? Number(payload.salary) : undefined,
    hireDate: payload.hireDate || null,
    status: payload.status,
    isActive: payload.isActive,
    emergencyContact,
  };
};

const buildEmployeeFilter = (query = {}) => {
  const filter = {};

  if (query.department) filter.department = query.department;
  if (query.role) filter.role = query.role;
  if (query.status) filter.status = query.status;
  if (query.isActive !== undefined) filter.isActive = query.isActive === 'true';

  if (query.search && query.search.trim()) {
    const search = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: search },
      { email: search },
      { employeeId: search },
      { position: search },
      { department: search },
    ];
  }

  return filter;
};

const buildEmployeeSort = (sortBy = 'createdAt', sortOrder = 'desc') => {
  const allowed = new Set(['name', 'department', 'position', 'role', 'hireDate', 'createdAt', 'salary', 'employeeId']);
  const key = allowed.has(sortBy) ? sortBy : 'createdAt';
  return { [key]: sortOrder === 'asc' ? 1 : -1 };
};

const findLinkedUserId = async (email) => {
  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('_id');
  return user?._id || null;
};

const ensureEmployee = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw createError(400, 'Invalid employee ID');
  const employee = await Employee.findById(id);
  if (!employee) throw createError(404, 'Employee not found');
  return employee;
};

const ensureActiveEmployee = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw createError(400, 'Invalid employee ID');
  const employee = await Employee.findOne({ _id: id, isActive: true });
  if (!employee) throw createError(404, 'Active employee not found');
  return employee;
};

const canAccessEmployee = async (requestUser, employee) => {
  if (!requestUser) return false;
  if (['admin', 'hr'].includes(requestUser.role)) return true;
  if (employee.userId && String(employee.userId) === String(requestUser._id)) return true;
  const selfEmployee = await Employee.findOne({ userId: requestUser._id }).select('_id');
  return selfEmployee ? String(selfEmployee._id) === String(employee._id) : false;
};

const listEmployees = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = buildEmployeeFilter(query);
  const sort = buildEmployeeSort(query.sortBy, query.sortOrder);

  const [total, employees, totals, departments] = await Promise.all([
    Employee.countDocuments(filter),
    Employee.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Employee.aggregate([
      {
        $group: {
          _id: null,
          totalEmployees: { $sum: 1 },
          activeEmployees: { $sum: { $cond: ['$isActive', 1, 0] } },
          inactiveEmployees: { $sum: { $cond: ['$isActive', 0, 1] } },
        },
      },
    ]),
    Employee.distinct('department', { department: { $ne: '' } }),
  ]);

  const totalPages = Math.max(Math.ceil(total / limit), 1);

  return {
    employees,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    stats: {
      totalEmployees: totals[0]?.totalEmployees || 0,
      activeEmployees: totals[0]?.activeEmployees || 0,
      inactiveEmployees: totals[0]?.inactiveEmployees || 0,
      departments: departments.length,
    },
    filters: {
      departments: departments.sort((left, right) => left.localeCompare(right)),
    },
  };
};

const getAssignableEmployees = async () => (
  Employee.find({ isActive: true })
    .select('employeeId name email role position department profilePhoto')
    .sort({ name: 1 })
    .lean()
);

const createEmployee = async (payload = {}) => {
  const data = normalizeEmployeePayload(payload);
  if (await Employee.exists({ email: data.email })) {
    throw createError(400, 'An employee with this email already exists');
  }

  const employee = await Employee.create({
    ...data,
    userId: await findLinkedUserId(data.email),
  });

  return employee;
};

const updateEmployee = async (id, payload = {}) => {
  const employee = await ensureEmployee(id);
  const data = normalizeEmployeePayload(payload);

  if (data.email && data.email !== employee.email) {
    if (await Employee.exists({ email: data.email, _id: { $ne: employee._id } })) {
      throw createError(400, 'An employee with this email already exists');
    }
    employee.email = data.email;
    employee.userId = await findLinkedUserId(data.email);
  }

  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && key !== 'email') {
      employee[key] = value;
    }
  }

  if (employee.userId) {
    await User.findByIdAndUpdate(employee.userId, {
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      role: employee.role,
      isActive: employee.isActive,
      profilePicture: employee.profilePhoto || undefined,
    }).catch(() => {});
  }

  await employee.save();
  return employee;
};

const toggleEmployeeStatus = async (id, isActive) => {
  const employee = await ensureEmployee(id);
  employee.isActive = Boolean(isActive);
  employee.status = employee.isActive ? 'active' : 'inactive';
  await employee.save();

  if (employee.userId) {
    await User.findByIdAndUpdate(employee.userId, { isActive: employee.isActive }).catch(() => {});
  }

  return employee;
};

const deleteEmployee = async (id) => {
  const employee = await ensureEmployee(id);
  await Promise.all([
    Lead.updateMany({ assignedTo: employee._id }, { assignedTo: null }),
    Campaign.updateMany({ assignedEmployee: employee._id }, { assignedEmployee: null }),
    Task.updateMany({ assignedTo: employee._id, assignedToModel: 'Employee' }, { assignedTo: null }),
  ]);
  await employee.deleteOne();
};

const buildAttendanceSummary = (attendance = []) => {
  const summary = { present: 0, absent: 0, leave: 0, remote: 0 };
  attendance.forEach((record) => {
    summary[record.status] = (summary[record.status] || 0) + 1;
  });
  return summary;
};

const buildPerformanceSummary = ({ reviews, leads }) => {
  const latestReview = reviews[0] || null;
  const rating = reviews.length
    ? Number((reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviews.length).toFixed(1))
    : 0;
  const completedLeads = leads.filter((lead) => ['won', 'lost'].includes(lead.status)).length;
  const closedDeals = leads.filter((lead) => lead.status === 'won').length;
  const productivity = leads.length ? Math.round((closedDeals / leads.length) * 100) : 0;

  return {
    averageRating: rating,
    latestReview,
    monthlyKpi: {
      assignedLeads: leads.length,
      completedLeads,
      closedDeals,
      productivity,
    },
  };
};

const getEmployeeProfile = async (id) => {
  const employee = await ensureEmployee(id);
  const monthRange = getMonthRange();
  const taskOwnerIds = [employee._id];
  if (employee.userId) taskOwnerIds.push(employee.userId);

  const [
    monthlyAttendance,
    allAttendance,
    leads,
    campaigns,
    tasks,
    salaries,
    reviews,
  ] = await Promise.all([
    Attendance.find({ employee: employee._id, date: { $gte: monthRange.start, $lt: monthRange.end } }).sort({ date: 1 }).lean(),
    Attendance.find({ employee: employee._id }).sort({ date: -1 }).limit(30).lean(),
    Lead.find({ assignedTo: employee._id }).select('name email status source createdAt').sort({ createdAt: -1 }).lean(),
    Campaign.find({ assignedEmployee: employee._id }).select('name status channel startDate endDate performance leadsGenerated createdAt').sort({ createdAt: -1 }).lean(),
    Task.find({ assignedTo: { $in: taskOwnerIds } }).select('title status priority dueDate completed createdAt').sort({ dueDate: 1, createdAt: -1 }).limit(10).lean(),
    Salary.find({ employee: employee._id }).sort({ payPeriod: -1 }).lean(),
    PerformanceReview.find({ employee: employee._id }).populate('reviewer', 'name email').sort({ createdAt: -1 }).lean(),
  ]);

  const salaryLatest = salaries[0] || null;
  const attendanceSummary = buildAttendanceSummary(monthlyAttendance);
  const performance = buildPerformanceSummary({ reviews, leads });

  const recentActivities = [
    ...allAttendance.slice(0, 5).map((item) => ({
      type: 'attendance',
      title: `${item.status} attendance`,
      date: item.date,
      meta: item.remarks || '',
    })),
    ...leads.slice(0, 5).map((item) => ({
      type: 'lead',
      title: `${item.name} lead ${item.status}`,
      date: item.createdAt,
      meta: item.source,
    })),
    ...campaigns.slice(0, 5).map((item) => ({
      type: 'campaign',
      title: `${item.name} campaign ${item.status}`,
      date: item.createdAt,
      meta: item.channel,
    })),
    ...tasks.slice(0, 5).map((item) => ({
      type: 'task',
      title: `${item.title} task ${item.status}`,
      date: item.dueDate || item.createdAt,
      meta: item.priority,
    })),
    ...reviews.slice(0, 3).map((item) => ({
      type: 'performance',
      title: `Performance review ${item.reviewPeriod}`,
      date: item.createdAt,
      meta: `${item.rating}/5`,
    })),
    ...salaries.slice(0, 3).map((item) => ({
      type: 'salary',
      title: `Salary ${item.payPeriod}`,
      date: item.paymentDate || item.createdAt,
      meta: item.status,
    })),
  ]
    .sort((left, right) => new Date(right.date) - new Date(left.date))
    .slice(0, 12);

  return {
    employee: employee.toObject(),
    attendance: {
      summary: attendanceSummary,
      monthlyReport: monthlyAttendance,
      recent: allAttendance,
    },
    assignments: {
      leads,
      campaigns,
      tasks,
    },
    performance: {
      ...performance,
      reviews,
      productivityGraph: monthlyAttendance.map((item) => ({
        label: new Date(item.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        value: item.status === 'present' || item.status === 'remote' ? 1 : 0,
      })),
    },
    salary: {
      current: salaryLatest,
      history: salaries,
      totalPaid: salaries.filter((item) => item.status === 'paid').reduce((sum, item) => sum + Number(item.amount || 0), 0),
    },
    recentActivities,
  };
};

const getAttendanceForEmployee = async (id, date) => {
  await ensureEmployee(id);
  const filter = { employee: id };
  if (date) {
    const { start, end } = getDayRange(date);
    filter.date = { $gte: start, $lt: end };
  }
  return Attendance.find(filter).sort({ date: -1 }).populate('recordedBy', 'name email').lean();
};

const getMonthlyAttendanceReport = async (id, month) => {
  await ensureEmployee(id);
  const range = getMonthRange(month);
  if (!range) throw createError(400, 'Month must use YYYY-MM format');
  const records = await Attendance.find({ employee: id, date: { $gte: range.start, $lt: range.end } }).sort({ date: 1 }).lean();
  return {
    month: month || `${range.start.getUTCFullYear()}-${String(range.start.getUTCMonth() + 1).padStart(2, '0')}`,
    summary: buildAttendanceSummary(records),
    records,
  };
};

const upsertAttendance = async (id, payload, recordedBy) => {
  await ensureEmployee(id);
  const { start } = getDayRange(payload.date);
  return Attendance.findOneAndUpdate(
    { employee: id, date: start },
    {
      $set: {
        status: payload.status || 'present',
        checkIn: payload.checkIn || null,
        checkOut: payload.checkOut || null,
        remarks: payload.remarks || '',
        recordedBy,
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
};

const checkInEmployee = async (id, recordedBy) => {
  return upsertAttendance(id, { status: 'present', checkIn: new Date(), date: new Date().toISOString().slice(0, 10) }, recordedBy);
};

const checkOutEmployee = async (id, recordedBy) => {
  await ensureEmployee(id);
  const { start } = getDayRange();
  const attendance = await Attendance.findOne({ employee: id, date: start });
  if (!attendance) throw createError(400, 'Check-in is required before check-out');
  attendance.checkOut = new Date();
  attendance.recordedBy = recordedBy;
  if (!attendance.status) attendance.status = 'present';
  await attendance.save();
  return attendance;
};

const createSalaryPayment = async (id, payload, createdBy) => {
  await ensureEmployee(id);
  return Salary.create({ employee: id, ...payload, createdBy });
};

const getSalaryPayments = async (id) => {
  await ensureEmployee(id);
  return Salary.find({ employee: id }).sort({ payPeriod: -1 }).lean();
};

const createPerformanceReview = async (id, payload, reviewer) => {
  await ensureEmployee(id);
  return PerformanceReview.create({ employee: id, ...payload, reviewer });
};

const getPerformanceReviews = async (id) => {
  await ensureEmployee(id);
  return PerformanceReview.find({ employee: id }).sort({ createdAt: -1 }).populate('reviewer', 'name email').lean();
};

module.exports = {
  canAccessEmployee,
  createEmployee,
  createPerformanceReview,
  createSalaryPayment,
  deleteEmployee,
  ensureActiveEmployee,
  ensureEmployee,
  getAssignableEmployees,
  getAttendanceForEmployee,
  getEmployeeProfile,
  getMonthlyAttendanceReport,
  getPerformanceReviews,
  getSalaryPayments,
  listEmployees,
  toggleEmployeeStatus,
  updateEmployee,
  upsertAttendance,
  checkInEmployee,
  checkOutEmployee,
};
