// ============================================================
//  YashBiz Marketing - Revenue Model
//  Defines the Revenue schema for MongoDB using Mongoose.
//  A revenue record represents an income transaction.
// ============================================================

const mongoose = require('mongoose');

// Revenue types
const REVENUE_TYPES = ['sale', 'subscription', 'service', 'other'];

const revenueSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Please provide a revenue amount'],
      min: [0, 'Revenue amount cannot be negative'],
    },
    type: {
      type: String,
      enum: REVENUE_TYPES,
      default: 'sale',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot be more than 500 characters'],
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    date: {
      type: Date,
      default: Date.now,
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

module.exports = mongoose.model('Revenue', revenueSchema);
module.exports.REVENUE_TYPES = REVENUE_TYPES;
