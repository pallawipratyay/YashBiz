const WhatsAppCampaign = require('../models/WhatsAppCampaign');
const WhatsAppMessage = require('../models/WhatsAppMessage');

const createCampaign = (data) => WhatsAppCampaign.create(data);
const findCampaign = (id) => WhatsAppCampaign.findById(id);
const claimCampaign = (id) => WhatsAppCampaign.findOneAndUpdate(
  { _id: id, status: 'draft' },
  { $set: { status: 'processing' } },
  { new: true }
);
const updateCampaign = (campaign) => campaign.save();
const listCampaigns = () => WhatsAppCampaign.find().sort({ createdAt: -1 });
const createMessage = (data) => WhatsAppMessage.create(data);
const updateMessage = (message) => message.save();
const findMessageByProviderId = (id) => WhatsAppMessage.findOne({ providerMessageId: id });
const listCampaignMessages = (campaignId) => WhatsAppMessage.find({ campaign: campaignId }).sort({ createdAt: -1 });

module.exports = { createCampaign, findCampaign, claimCampaign, updateCampaign, listCampaigns, createMessage, updateMessage, findMessageByProviderId, listCampaignMessages };
