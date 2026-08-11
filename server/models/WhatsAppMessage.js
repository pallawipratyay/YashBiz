const mongoose = require('mongoose');

const DELIVERY_STATUSES = ['pending', 'sent', 'delivered', 'read', 'failed'];

const whatsAppMessageSchema = new mongoose.Schema(
  {
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'WhatsAppCampaign', default: null, index: true },
    recipient: { type: String, required: true, trim: true, index: true },
    recipientName: { type: String, trim: true, maxlength: 150 },
    content: { type: String, required: true, maxlength: 4096 },
    providerMessageId: { type: String, unique: true, sparse: true },
    deliveryStatus: { type: String, enum: DELIVERY_STATUSES, default: 'pending' },
    statusUpdatedAt: { type: Date, default: null },
    error: { type: String, default: null, maxlength: 500 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

whatsAppMessageSchema.index({ campaign: 1, deliveryStatus: 1 });

module.exports = mongoose.model('WhatsAppMessage', whatsAppMessageSchema);
module.exports.DELIVERY_STATUSES = DELIVERY_STATUSES;
