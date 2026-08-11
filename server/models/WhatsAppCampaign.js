const mongoose = require('mongoose');

const WHATSAPP_CAMPAIGN_STATUSES = ['draft', 'processing', 'sent', 'partially_failed', 'failed'];

const whatsAppCampaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 4096 },
    status: { type: String, enum: WHATSAPP_CAMPAIGN_STATUSES, default: 'draft' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

whatsAppCampaignSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('WhatsAppCampaign', whatsAppCampaignSchema);
