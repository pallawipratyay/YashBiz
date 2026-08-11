const AuditLog = require('../models/AuditLog');

// Records successful and failed state-changing requests without delaying the response.
const audit = (action, resource) => (req, res, next) => {
  res.on('finish', () => {
    if (!req.user || res.statusCode >= 500) return;
    AuditLog.create({ actor: req.user._id, action, resource, resourceId: req.params.id || null, method: req.method, path: req.originalUrl, statusCode: res.statusCode, ipAddress: req.ip, metadata: { query: req.query } }).catch(() => {});
  });
  next();
};
module.exports = { audit };
