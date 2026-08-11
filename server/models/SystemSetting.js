const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema({
  key: { type: String, required: true, trim: true, unique: true, maxlength: 100 },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  description: { type: String, trim: true, maxlength: 500 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
module.exports = mongoose.model('SystemSetting', systemSettingSchema);
