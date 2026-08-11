// ============================================================
//  YashBiz Marketing - Customer Model
//  Defines the Customer schema for MongoDB using Mongoose.
//  A customer is a business/client that has onboarded with us.
// ============================================================

const mongoose = require('mongoose');

// Customer statuses
const CUSTOMER_STATUSES = ['active', 'inactive', 'prospect'];

const customerNoteSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, 'Please provide a customer note'],
      trim: true,
      maxlength: [500, 'Customer note cannot be more than 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a customer name'],
      trim: true,
      maxlength: [150, 'Customer name cannot be more than 150 characters'],
      match: [/^[a-zA-Z\s]+$/, 'Name should contain only letters and spaces.'],
    },
    email: {
      type: String,
      required: [true, 'Please provide a customer email'],
      lowercase: true,
      trim: true,
      unique: true,
      match: [
        /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/,
        'Enter a valid email address.',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Phone is required.'],
      trim: true,
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits.'],
    },
    company: {
      type: String,
      required: [true, 'Company is required.'],
      trim: true,
      maxlength: [150, 'Company name cannot be more than 150 characters'],
      validate: {
        validator: (value) => /^[a-zA-Z\s&.,-]+$/.test(value) && /[a-zA-Z]/.test(value),
        message: 'Company should contain letters and only spaces, &, ., -, and commas.',
      },
    },
    status: {
      type: String,
      enum: CUSTOMER_STATUSES,
      default: 'active',
    },
    notes: {
      type: [customerNoteSchema],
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

customerSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Customer', customerSchema);
module.exports.CUSTOMER_STATUSES = CUSTOMER_STATUSES;
