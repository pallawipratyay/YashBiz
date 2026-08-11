const Revenue = require('../models/Revenue');
const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const { createPdf, createExcel } = require('../utils/reportExport');
const { createError } = require('../utils/errorHelper');

const dateFilter = (query, field) => {
  const filter = {};
  if (query.from || query.to) {
    filter[field] = {};
    if (query.from) filter[field].$gte = new Date(`${query.from}T00:00:00.000Z`);
    if (query.to) filter[field].$lte = new Date(`${query.to}T23:59:59.999Z`);
  }
  return filter;
};

const dateLabel = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');
const monthLabel = (value) => value || '';

const dailyData = async (query) => {
  const stats = await Revenue.aggregate([
    {
      $match: {
        type: 'sale',
        ...dateFilter(query, 'date'),
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date', timezone: 'UTC' } },
        totalSales: { $sum: '$amount' },
        transactions: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const rows = stats.map((item) => ({
    date: item._id,
    totalSales: item.totalSales,
    transactions: item.transactions,
  }));

  return {
    title: 'Daily Sales Report',
    columns: ['date', 'totalSales', 'transactions'],
    rows,
    summary: {
      totalSales: rows.reduce((sum, row) => sum + row.totalSales, 0),
      transactions: rows.reduce((sum, row) => sum + row.transactions, 0),
    },
  };
};

const salesData = async (query) => {
  const months = Number.parseInt(query.months, 10) || 12;
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months + 1, 1));
  const sales = await Revenue.aggregate([
    {
      $match: {
        type: 'sale',
        date: { $gte: start },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } },
        totalSales: { $sum: '$amount' },
        transactions: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const rows = Array.from({ length: months }, (_, index) => {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1));
    const month = date.toISOString().slice(0, 7);
    return {
      month,
      totalSales: sales.find((item) => item._id === month)?.totalSales || 0,
      transactions: sales.find((item) => item._id === month)?.transactions || 0,
    };
  });

  return {
    title: 'Monthly Sales Report',
    columns: ['month', 'totalSales', 'transactions'],
    rows,
    summary: {
      totalSales: rows.reduce((sum, row) => sum + row.totalSales, 0),
      transactions: rows.reduce((sum, row) => sum + row.transactions, 0),
    },
  };
};

const revenueData = async (query) => {
  const revenues = await Revenue.find(dateFilter(query, 'date')).populate('customer', 'name company').sort({ date: -1 });
  const rows = revenues.map((item) => ({
    date: dateLabel(item.date),
    type: item.type,
    customer: item.customer?.name || 'Unassigned',
    amount: item.amount,
    description: item.description || '',
  }));
  const byType = rows.reduce((output, row) => ({ ...output, [row.type]: (output[row.type] || 0) + row.amount }), {});

  return {
    title: 'Revenue Report',
    columns: ['date', 'type', 'customer', 'amount', 'description'],
    rows,
    summary: {
      totalRevenue: rows.reduce((total, row) => total + row.amount, 0),
      byType,
    },
  };
};

const customerData = async (query) => {
  const customers = await Customer.find(dateFilter(query, 'createdAt')).sort({ createdAt: -1 });
  const rows = customers.map((item) => ({
    name: item.name,
    email: item.email,
    phone: item.phone || '',
    company: item.company || '',
    status: item.status,
    createdAt: dateLabel(item.createdAt),
  }));
  const byStatus = rows.reduce((output, row) => ({ ...output, [row.status]: (output[row.status] || 0) + 1 }), {});
  return {
    title: 'Customer Report',
    columns: ['name', 'email', 'phone', 'company', 'status', 'createdAt'],
    rows,
    summary: {
      totalCustomers: rows.length,
      byStatus,
    },
  };
};

const leadData = async (query) => {
  const leads = await Lead.find(dateFilter(query, 'createdAt')).populate('assignedTo', 'name').sort({ createdAt: -1 });
  const rows = leads.map((item) => ({
    name: item.name,
    email: item.email,
    phone: item.phone || '',
    source: item.source,
    status: item.status,
    assignedTo: item.assignedTo?.name || 'Unassigned',
    createdAt: dateLabel(item.createdAt),
  }));
  const byStatus = rows.reduce((output, row) => ({ ...output, [row.status]: (output[row.status] || 0) + 1 }), {});
  return {
    title: 'Lead Report',
    columns: ['name', 'email', 'phone', 'source', 'status', 'assignedTo', 'createdAt'],
    rows,
    summary: {
      totalLeads: rows.length,
      byStatus,
    },
  };
};

const campaignPerformanceData = async (query) => {
  const campaigns = await Campaign.find(dateFilter(query, 'createdAt')).sort({ createdAt: -1 });
  const rows = campaigns.map((campaign) => ({
    name: campaign.name,
    channel: campaign.channel,
    status: campaign.status,
    budget: campaign.budget,
    spent: campaign.spent,
    performance: campaign.performance,
    reach: campaign.reach,
    leadsGenerated: campaign.leadsGenerated,
    conversionRate: campaign.conversionRate,
    createdAt: dateLabel(campaign.createdAt),
  }));

  return {
    title: 'Campaign Performance Report',
    columns: ['name', 'channel', 'status', 'budget', 'spent', 'performance', 'reach', 'leadsGenerated', 'conversionRate', 'createdAt'],
    rows,
    summary: {
      totalBudget: rows.reduce((sum, row) => sum + Number(row.budget || 0), 0),
      totalSpent: rows.reduce((sum, row) => sum + Number(row.spent || 0), 0),
      totalReach: rows.reduce((sum, row) => sum + Number(row.reach || 0), 0),
      totalLeads: rows.reduce((sum, row) => sum + Number(row.leadsGenerated || 0), 0),
      averagePerformance: rows.length ? rows.reduce((sum, row) => sum + Number(row.performance || 0), 0) / rows.length : 0,
    },
  };
};

const monthlyData = async (query) => {
  const months = Number.parseInt(query.months, 10) || 12;
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months + 1, 1));
  const groupByMonth = (model, field, value = null) => model.aggregate([
    { $match: { [field]: { $gte: start }, ...(value ? { type: value } : {}) } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: `$${field}`, timezone: 'UTC' } }, total: { $sum: value ? '$amount' : 1 } } },
  ]);

  const [sales, customers, leads] = await Promise.all([
    groupByMonth(Revenue, 'date', 'sale'),
    groupByMonth(Customer, 'createdAt'),
    groupByMonth(Lead, 'createdAt'),
  ]);

  const revenueAmounts = await Revenue.aggregate([
    { $match: { date: { $gte: start } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } }, total: { $sum: '$amount' } } },
  ]);

  const toMap = (entries) => new Map(entries.map((entry) => [entry._id, entry.total]));
  const [revenueMap, salesMap, customerMap, leadMap] = [toMap(revenueAmounts), toMap(sales), toMap(customers), toMap(leads)];

  const rows = Array.from({ length: months }, (_, index) => {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1));
    const month = date.toISOString().slice(0, 7);
    return {
      month,
      revenue: revenueMap.get(month) || 0,
      sales: salesMap.get(month) || 0,
      newCustomers: customerMap.get(month) || 0,
      newLeads: leadMap.get(month) || 0,
    };
  });

  return {
    title: 'Monthly Analytics',
    columns: ['month', 'revenue', 'sales', 'newCustomers', 'newLeads'],
    rows,
    summary: {
      totalRevenue: rows.reduce((sum, row) => sum + row.revenue, 0),
      totalSales: rows.reduce((sum, row) => sum + row.sales, 0),
      newCustomers: rows.reduce((sum, row) => sum + row.newCustomers, 0),
      newLeads: rows.reduce((sum, row) => sum + row.newLeads, 0),
    },
  };
};

const getReportData = async (type, query) => {
  const reports = {
    daily: dailyData,
    sales: salesData,
    revenue: revenueData,
    customers: customerData,
    leads: leadData,
    campaigns: campaignPerformanceData,
    monthly: monthlyData,
  };

  if (!reports[type]) throw createError(400, 'Unsupported report type');
  return reports[type](query);
};

const respondReport = (type) => async (req, res, next) => {
  try {
    const report = await getReportData(type, req.query);
    res.status(200).json({ status: 'success', message: `${report.title} retrieved successfully`, data: { report } });
  } catch (error) {
    next(error);
  }
};

const exportReport = async (req, res, next) => {
  try {
    const report = await getReportData(req.query.report, req.query);
    const filename = `${req.query.report}-report-${new Date().toISOString().slice(0, 10)}`;

    if (req.query.format === 'pdf') {
      res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${filename}.pdf"` });
      return res.status(200).send(createPdf(report.title, report.columns, report.rows));
    }

    res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="${filename}.xlsx"` });
    return res.status(200).send(createExcel(report.columns, report.rows));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDailySalesReport: respondReport('daily'),
  getSalesReport: respondReport('sales'),
  getRevenueReport: respondReport('revenue'),
  getCustomerReport: respondReport('customers'),
  getLeadReport: respondReport('leads'),
  getCampaignPerformanceReport: respondReport('campaigns'),
  getMonthlyAnalytics: respondReport('monthly'),
  exportReport,
};
