const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  action: { type: String, required: true, trim: true, maxlength: 120 },
  resource: { type: String, required: true, trim: true, maxlength: 100 },
  resourceId: { type: String, default: null },
  method: { type: String, required: true },
  path: { type: String, required: true, maxlength: 500 },
  statusCode: { type: Number, required: true },
  ipAddress: { type: String, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });
auditLogSchema.index({ createdAt: -1, resource: 1 });
module.exports = mongoose.model('AuditLog', auditLogSchema);
