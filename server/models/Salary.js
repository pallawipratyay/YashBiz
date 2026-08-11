const mongoose = require('mongoose');

const SALARY_PAYMENT_STATUSES = ['pending', 'paid', 'cancelled'];

const salarySchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    amount: { type: Number, required: true, min: [0, 'Salary amount cannot be negative'] },
    payPeriod: { type: String, required: true, match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Pay period must use YYYY-MM format'] },
    paymentDate: { type: Date, default: null },
    status: { type: String, enum: SALARY_PAYMENT_STATUSES, default: 'pending' },
    notes: { type: String, trim: true, maxlength: [500, 'Notes cannot exceed 500 characters'] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

salarySchema.index({ employee: 1, payPeriod: 1 }, { unique: true });

module.exports = mongoose.model('Salary', salarySchema);
module.exports.SALARY_PAYMENT_STATUSES = SALARY_PAYMENT_STATUSES;
