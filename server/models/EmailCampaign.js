const mongoose = require('mongoose');

const EMAIL_CAMPAIGN_STATUSES = ['draft', 'scheduled', 'processing', 'sent', 'partially_failed', 'failed'];
const RECIPIENT_STATUSES = ['pending', 'sent', 'failed'];

const recipientSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, trim: true, maxlength: 150 },
    variables: { type: Map, of: String, default: {} },
    status: { type: String, enum: RECIPIENT_STATUSES, default: 'pending' },
    sentAt: { type: Date, default: null },
    error: { type: String, default: null },
  },
  { _id: false }
);

const emailCampaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    html: { type: String, required: true, maxlength: 100000 },
    template: { type: mongoose.Schema.Types.ObjectId, ref: 'EmailTemplate', default: null },
    recipients: { type: [recipientSchema], required: true, validate: [(value) => value.length > 0, 'At least one recipient is required'] },
    status: { type: String, enum: EMAIL_CAMPAIGN_STATUSES, default: 'draft' },
    scheduledAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

emailCampaignSchema.index({ status: 1, scheduledAt: 1 });

module.exports = mongoose.model('EmailCampaign', emailCampaignSchema);
module.exports.EMAIL_CAMPAIGN_STATUSES = EMAIL_CAMPAIGN_STATUSES;
