// ============================================================
//  YashBiz Marketing - Campaign Model
//  Defines the Campaign schema for MongoDB using Mongoose.
//  A campaign is a marketing initiative with a budget and dates.
// ============================================================

const mongoose = require('mongoose');

const CAMPAIGN_STATUSES = ['draft', 'active', 'paused', 'completed'];
const CAMPAIGN_CHANNELS = ['email', 'sms', 'whatsapp', 'social', 'phone', 'website'];

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a campaign name'],
      trim: true,
      maxlength: [200, 'Campaign name cannot be more than 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot be more than 500 characters'],
    },
    channel: {
      type: String,
      enum: CAMPAIGN_CHANNELS,
      default: 'email',
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: 'draft',
    },
    budget: {
      type: Number,
      default: 0,
      min: [0, 'Budget cannot be negative'],
    },
    spent: {
      type: Number,
      default: 0,
      min: [0, 'Spent amount cannot be negative'],
    },
    performance: {
      type: Number,
      default: 0,
      min: [0, 'Performance cannot be negative'],
      max: [100, 'Performance cannot exceed 100'],
    },
    reach: {
      type: Number,
      default: 0,
      min: [0, 'Reach cannot be negative'],
    },
    leadsGenerated: {
      type: Number,
      default: 0,
      min: [0, 'Leads cannot be negative'],
    },
    conversionRate: {
      type: Number,
      default: 0,
      min: [0, 'Conversion rate cannot be negative'],
      max: [100, 'Conversion rate cannot exceed 100'],
    },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

campaignSchema.index({ status: 1, channel: 1, assignedEmployee: 1, createdAt: -1 });

module.exports = mongoose.model('Campaign', campaignSchema);
module.exports.CAMPAIGN_STATUSES = CAMPAIGN_STATUSES;
module.exports.CAMPAIGN_CHANNELS = CAMPAIGN_CHANNELS;
