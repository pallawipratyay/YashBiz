// ============================================================
//  YashBiz Marketing - Session Model
//  Tracks active login sessions per user so users can view their
//  active devices and log out from all devices.
// ============================================================

const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenId: { type: String, required: true, unique: true },
    userAgent: { type: String, trim: true, maxlength: 500, default: '' },
    ipAddress: { type: String, trim: true, maxlength: 100, default: '' },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

sessionSchema.index({ user: 1, isActive: 1, lastActiveAt: -1 });

module.exports = mongoose.model('Session', sessionSchema);
