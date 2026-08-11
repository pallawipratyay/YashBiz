// ============================================================
//  YashBiz Marketing - Lead Model
//  Defines the Lead schema for MongoDB using Mongoose.
//  A lead is a potential customer in the sales pipeline.
// ============================================================

const mongoose = require('mongoose');

// Lead sources
const LEAD_SOURCES = ['web', 'referral', 'social', 'email', 'call', 'other'];

// Lead statuses
const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

const leadNoteSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, 'Please provide a note message'],
      trim: true,
      maxlength: [2000, 'A lead note cannot be more than 2000 characters'],
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [50, 'Name cannot exceed 50 characters.'],
      match: [/^[a-zA-Z ]+$/, 'Name should contain only letters and spaces.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      lowercase: true,
      trim: true,
      match: [
        /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z]{2,6})+$/,
        'Enter a valid email address.',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Phone is required.'],
      trim: true,
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits.'],
    },
    source: {
      type: String,
      enum: LEAD_SOURCES,
      default: 'web',
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: 'new',
    },
assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    notes: {
      type: [leadNoteSchema],
      default: [],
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

leadSchema.index({ status: 1, assignedTo: 1, createdAt: -1 });
leadSchema.index({ email: 1 });

module.exports = mongoose.model('Lead', leadSchema);
module.exports.LEAD_SOURCES = LEAD_SOURCES;
module.exports.LEAD_STATUSES = LEAD_STATUSES;
