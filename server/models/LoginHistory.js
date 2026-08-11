// ============================================================
//  YashBiz Marketing - LoginHistory Model
//  Records login attempts (successful and failed) for auditing
//  and the Security tab's login history view.
// ============================================================

const mongoose = require('mongoose');

const loginHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    ipAddress: { type: String, trim: true, maxlength: 100, default: '' },
    userAgent: { type: String, trim: true, maxlength: 500, default: '' },
    success: { type: Boolean, default: false },
    loginAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

loginHistorySchema.index({ user: 1, loginAt: -1 });
loginHistorySchema.index({ email: 1, loginAt: -1 });

module.exports = mongoose.model('LoginHistory', loginHistorySchema);
