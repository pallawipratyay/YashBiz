const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const Employee = require('../models/Employee');
const Revenue = require('../models/Revenue');
const Notification = require('../models/Notification');
const Task = require('../models/Task');

const getTodayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

const getMonthLabel = (date) => date.toLocaleString('en-IN', { month: 'short' });

const getRevenueByMonth = async () => {
  const start = new Date();
  start.setMonth(start.getMonth() - 11, 1);
  start.setHours(0, 0, 0, 0);

  const rows = await Revenue.aggregate([
    { $match: { date: { $gte: start } } },
    { $group: { _id: { year: { $year: '$date' }, month: { $month: '$date' } }, total: { $sum: { $ifNull: ['$amount', 0] } } } },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const totals = new Map(rows.map((row) => [`${row._id.year}-${row._id.month}`, row.total]));

  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    return {
      label: getMonthLabel(date),
      total: totals.get(`${date.getFullYear()}-${date.getMonth() + 1}`) || 0,
    };
  });
};

const getCustomerGrowth = async () => {
  const start = new Date();
  start.setMonth(start.getMonth() - 5, 1);
  start.setHours(0, 0, 0, 0);

  const rows = await Customer.aggregate([
    { $match: { createdAt: { $gte: start } } },
    { $project: { monthKey: { $dateToString: { format: '%Y-%m', date: '$createdAt' } } } },
    { $group: { _id: '$monthKey', total: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  const totals = new Map(rows.map((row) => [row._id, row.total]));
  const items = [];

  for (let index = 0; index < 6; index += 1) {
    const cursor = new Date(start.getFullYear(), start.getMonth() + index, 1);
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
    items.push({ label: getMonthLabel(cursor), value: totals.get(key) || 0 });
  }

  return items;
};

const getLeadConversion = async () => {
  const start = new Date();
  start.setMonth(start.getMonth() - 5, 1);
  start.setHours(0, 0, 0, 0);

  const rows = await Lead.aggregate([
    { $match: { createdAt: { $gte: start } } },
    { $project: { monthKey: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, status: 1 } },
    { $group: { _id: { monthKey: '$monthKey', status: '$status' }, total: { $sum: 1 } } },
    { $sort: { '_id.monthKey': 1 } },
  ]);

  const buckets = new Map();
  rows.forEach((row) => {
    const key = row._id.monthKey;
    const current = buckets.get(key) || { total: 0, won: 0 };
    current.total += row.total;
    if (row._id.status === 'won') current.won += row.total;
    buckets.set(key, current);
  });

  const items = [];
  for (let index = 0; index < 6; index += 1) {
    const cursor = new Date(start.getFullYear(), start.getMonth() + index, 1);
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
    const bucket = buckets.get(key) || { total: 0, won: 0 };
    const rate = bucket.total ? Math.round((bucket.won / bucket.total) * 100) : 0;
    items.push({ label: getMonthLabel(cursor), value: rate });
  }

  return items;
};

const getTopEmployee = async () => {
  const topLeadWinner = await Lead.aggregate([
    { $match: { status: 'won', assignedTo: { $ne: null } } },
    { $group: { _id: '$assignedTo', wins: { $sum: 1 } } },
    { $sort: { wins: -1 } },
    { $limit: 1 },
  ]);

  if (topLeadWinner.length) {
    const leader = await Employee.findById(topLeadWinner[0]._id).select('name position department role isActive').lean();
    if (leader) {
      return {
        name: leader.name,
        position: leader.position || leader.role,
        department: leader.department || 'Sales',
        performance: `${topLeadWinner[0].wins} won leads`,
      };
    }
  }

  const fallback = await Employee.findOne({ isActive: true }).select('name position department role').sort({ createdAt: -1 }).lean();
  if (!fallback) {
    return null;
  }

  return {
    name: fallback.name,
    position: fallback.position || fallback.role,
    department: fallback.department || 'Operations',
    performance: 'Active now',
  };
};

const getDashboardStats = async (req, res, next) => {
  try {
    const { start: todayStart, end: todayEnd } = getTodayRange();
    const [
totalCustomers,
      totalLeads,
      totalCampaigns,
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      revenueResult,
      recentCustomers,
      recentLeads,
      recentNotifications,
      recentCampaigns,
      upcomingTasks,
      todayFollowUps,
      monthlyRevenue,
      customerGrowth,
      leadConversion,
      topEmployee,
    ] = await Promise.all([
Customer.countDocuments(),
      Lead.countDocuments(),
      Campaign.countDocuments(),
      Employee.countDocuments(),
      Employee.countDocuments({ isActive: true }),
      Employee.countDocuments({ isActive: false }),
      Revenue.aggregate([{ $group: { _id: null, total: { $sum: { $ifNull: ['$amount', 0] } } } }]),
      Customer.find().select('name email company status createdAt').sort({ createdAt: -1 }).limit(5).lean(),
      Lead.find().select('name email source status createdAt').sort({ createdAt: -1 }).limit(5).lean(),
      Notification.find({ recipient: req.user._id }).select('title message type link readAt createdAt').sort({ createdAt: -1 }).limit(5).lean(),
      Campaign.find().select('name status channel performance leadsGenerated budget spent startDate endDate createdAt').sort({ createdAt: -1 }).limit(5).lean(),
      Task.find({ dueDate: { $gte: new Date() }, status: { $nin: ['completed', 'cancelled'] } }).select('title description priority status dueDate assignedTo completed').populate('assignedTo', 'name email').sort({ dueDate: 1 }).limit(5).lean(),
      Task.find({ dueDate: { $gte: todayStart, $lte: todayEnd }, status: { $nin: ['completed', 'cancelled'] } }).select('title description priority status dueDate assignedTo completed').populate('assignedTo', 'name email').sort({ priority: -1, dueDate: 1 }).limit(5).lean(),
      getRevenueByMonth(),
      getCustomerGrowth(),
      getLeadConversion(),
      getTopEmployee(),
    ]);

    const recentActivities = [
      ...recentNotifications.map((item) => ({ type: 'notification', ...item, createdAt: item.createdAt || new Date() })),
      ...recentCustomers.map((item) => ({ type: 'customer', ...item, createdAt: item.createdAt || new Date() })),
      ...recentLeads.map((item) => ({ type: 'lead', ...item, createdAt: item.createdAt || new Date() })),
      ...recentCampaigns.map((item) => ({ type: 'campaign', ...item, createdAt: item.createdAt || new Date() })),
    ].sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt)).slice(0, 8);

    res.status(200).json({
      status: 'success',
      data: {
totals: {
          totalCustomers,
          totalLeads,
          totalEmployees,
          activeEmployees,
          inactiveEmployees,
          totalCampaigns,
          totalRevenue: revenueResult[0]?.total || 0,
        },
        recentCustomers,
        recentLeads,
        recentNotifications,
        recentCampaigns,
        recentActivities,
        monthlyRevenue,
        customerGrowth,
        leadConversion,
        topEmployee,
        upcomingTasks,
        todayFollowUps,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getTodaysTasks = async (req, res, next) => {
  try {
    const { start, end } = getTodayRange();
    const tasks = await Task.find({ dueDate: { $gte: start, $lte: end }, status: { $nin: ['completed', 'cancelled'] } })
      .select('title description priority status dueDate assignedTo completed')
      .populate('assignedTo', 'name email')
      .sort({ priority: -1, dueDate: 1 });

    res.status(200).json({ status: 'success', data: { tasks, total: tasks.length } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats, getTodaysTasks };
