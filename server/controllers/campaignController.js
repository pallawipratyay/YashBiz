const Campaign = require('../models/Campaign');
const { ensureActiveEmployee } = require('../services/employeeService');
const { createError } = require('../utils/errorHelper');

const normalizeCampaignPayload = (body = {}) => ({
  ...body,
  budget: Number(body.budget || 0),
  spent: Number(body.spent || 0),
  performance: Number(body.performance || 0),
  reach: Number(body.reach || 0),
  leadsGenerated: Number(body.leadsGenerated || 0),
  conversionRate: Number(body.conversionRate || 0),
  assignedEmployee: body.assignedEmployee || null,
});

const normalizeAnalyticsNumber = (value) => Number(value || 0);

const parsePage = (query) => {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 10, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

const buildFilter = (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.channel) filter.channel = query.channel;
  if (query.assignedEmployee) filter.assignedEmployee = query.assignedEmployee;

  if (query.search) {
    const searchTerm = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: new RegExp(searchTerm, 'i') },
      { description: new RegExp(searchTerm, 'i') },
      { channel: new RegExp(searchTerm, 'i') },
    ];
  }

  return filter;
};

const getCampaigns = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePage(req.query);
    const filter = buildFilter(req.query);

    const [total, campaigns] = await Promise.all([
      Campaign.countDocuments(filter),
      Campaign.find(filter).populate('assignedEmployee', 'name employeeId position').sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    res.json({
      status: 'success',
      data: {
        campaigns,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(Math.ceil(total / limit), 1),
          hasNextPage: page * limit < total,
          hasPrevPage: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const getCampaign = async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id).populate('assignedEmployee', 'name employeeId position department');
    if (!campaign) return next(createError(404, 'Campaign not found'));
    res.json({ status: 'success', data: { campaign } });
  } catch (error) {
    next(error);
  }
};

const createCampaign = async (req, res, next) => {
  try {
    const payload = normalizeCampaignPayload(req.body);
    if (payload.assignedEmployee) await ensureActiveEmployee(payload.assignedEmployee);
    const campaign = await Campaign.create(payload);
    const hydratedCampaign = await Campaign.findById(campaign._id).populate('assignedEmployee', 'name employeeId position department');
    res.status(201).json({ status: 'success', message: 'Campaign created successfully', data: { campaign: hydratedCampaign } });
  } catch (error) {
    next(error);
  }
};

const updateCampaign = async (req, res, next) => {
  try {
    const payload = normalizeCampaignPayload(req.body);
    if (payload.assignedEmployee) await ensureActiveEmployee(payload.assignedEmployee);
    const campaign = await Campaign.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true }).populate('assignedEmployee', 'name employeeId position department');
    if (!campaign) return next(createError(404, 'Campaign not found'));
    res.json({ status: 'success', message: 'Campaign updated successfully', data: { campaign } });
  } catch (error) {
    next(error);
  }
};

const deleteCampaign = async (req, res, next) => {
  try {
    const campaign = await Campaign.findByIdAndDelete(req.params.id);
    if (!campaign) return next(createError(404, 'Campaign not found'));
    res.json({ status: 'success', message: 'Campaign deleted successfully', data: {} });
  } catch (error) {
    next(error);
  }
};

const getCampaignAnalytics = async (req, res, next) => {
  try {
    const [summary] = await Campaign.aggregate([
      {
        $group: {
          _id: null,
          totalBudget: { $sum: '$budget' },
          totalSpent: { $sum: '$spent' },
          totalReach: { $sum: '$reach' },
          totalLeads: { $sum: '$leadsGenerated' },
          averagePerformance: { $avg: '$performance' },
        },
      },
    ]);

    const statusBreakdown = await Campaign.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const channelBreakdown = await Campaign.aggregate([
      { $group: { _id: '$channel', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const monthlyPerformance = await Campaign.aggregate([
      {
        $group: {
          _id: { month: { $month: '$createdAt' }, year: { $year: '$createdAt' } },
          campaigns: { $sum: 1 },
          budget: { $sum: '$budget' },
          spent: { $sum: '$spent' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      {
        $project: {
          _id: 0,
          label: {
            $concat: [
              { $toString: '$_id.year' },
              '-',
              {
                $dateToString: {
                  date: {
                    $dateFromParts: {
                      year: '$_id.year',
                      month: '$_id.month',
                      day: 1,
                    },
                  },
                  format: '%b',
                },
              },
            ],
          },
          campaigns: 1,
          budget: 1,
          spent: 1,
        },
      },
    ]);

    const analytics = {
      totalBudget: normalizeAnalyticsNumber(summary?.totalBudget),
      totalSpent: normalizeAnalyticsNumber(summary?.totalSpent),
      totalReach: normalizeAnalyticsNumber(summary?.totalReach),
      totalLeads: normalizeAnalyticsNumber(summary?.totalLeads),
      averagePerformance: Number(normalizeAnalyticsNumber(summary?.averagePerformance).toFixed(1)),
      budgetBurnRate: summary?.totalBudget ? Number(((summary.totalSpent / summary.totalBudget) * 100).toFixed(1)) : 0,
      statusBreakdown,
      channelBreakdown,
      monthlyPerformance,
    };

    res.json({ status: 'success', data: { analytics } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getCampaignAnalytics,
};
