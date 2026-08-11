const mongoose = require('mongoose');

const emailTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    html: { type: String, required: true, maxlength: 100000 },
    description: { type: String, trim: true, maxlength: 500 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

emailTemplateSchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('EmailTemplate', emailTemplateSchema);
