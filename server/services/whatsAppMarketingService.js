const repository = require('../repositories/whatsAppRepository');
const { callWhatsAppApi } = require('../infrastructure/whatsAppCloudClient');
const { createError } = require('../utils/errorHelper');

const normalizePhone = (phone) => String(phone).replace(/[^\d]/g, '');
const personalize = (content, recipient) => content.replace(/{{\s*(name|phone)\s*}}/g, (_, key) => key === 'name' ? (recipient.name || '') : normalizePhone(recipient.phone));

const sendAndRecord = async ({ campaign = null, recipient, content, createdBy }) => {
  const message = await repository.createMessage({
    campaign,
    recipient: normalizePhone(recipient.phone),
    recipientName: recipient.name,
    content,
    createdBy,
  });
  try {
    message.providerMessageId = await callWhatsAppApi(message.recipient, content);
    message.deliveryStatus = 'sent';
    message.statusUpdatedAt = new Date();
    await repository.updateMessage(message);
  } catch (error) {
    message.deliveryStatus = 'failed';
    message.statusUpdatedAt = new Date();
    message.error = error.message.slice(0, 500);
    await repository.updateMessage(message);
    throw error;
  }
  return message;
};

const sendSingleMessage = ({ phone, name, message, createdBy }) => sendAndRecord({
  recipient: { phone, name }, content: message, createdBy,
});

const createCampaign = ({ name, message, createdBy }) => repository.createCampaign({ name, message, createdBy });

const dispatchCampaign = async (campaignId, recipients, createdBy) => {
  const campaign = await repository.claimCampaign(campaignId);
  if (!campaign) throw createError(409, 'Campaign is unavailable for sending');

  let sent = 0;
  let failed = 0;
  for (const recipient of recipients) {
    try {
      await sendAndRecord({ campaign: campaign._id, recipient, content: personalize(campaign.message, recipient), createdBy });
      sent += 1;
    } catch (error) { failed += 1; }
  }
  campaign.status = failed === 0 ? 'sent' : sent === 0 ? 'failed' : 'partially_failed';
  campaign.sentAt = new Date();
  await repository.updateCampaign(campaign);
  return campaign;
};

const createAndDispatchBroadcast = async ({ name, message, recipients, createdBy }) => {
  const campaign = await createCampaign({ name, message, createdBy });
  return dispatchCampaign(campaign._id, recipients, createdBy);
};

const processDeliveryStatus = async ({ id, status, timestamp, errors }) => {
  if (!['sent', 'delivered', 'read', 'failed'].includes(status)) return null;
  const message = await repository.findMessageByProviderId(id);
  if (!message) return null;
  message.deliveryStatus = status;
  message.statusUpdatedAt = timestamp ? new Date(Number(timestamp) * 1000) : new Date();
  if (status === 'failed' && errors?.[0]?.title) message.error = errors[0].title.slice(0, 500);
  return repository.updateMessage(message);
};

const getCampaignReport = async (campaignId) => {
  const campaign = await repository.findCampaign(campaignId);
  if (!campaign) throw createError(404, 'WhatsApp campaign not found');
  const messages = await repository.listCampaignMessages(campaignId);
  return {
    campaign,
    totals: {
      recipients: messages.length,
      pending: messages.filter((item) => item.deliveryStatus === 'pending').length,
      sent: messages.filter((item) => item.deliveryStatus === 'sent').length,
      delivered: messages.filter((item) => item.deliveryStatus === 'delivered').length,
      read: messages.filter((item) => item.deliveryStatus === 'read').length,
      failed: messages.filter((item) => item.deliveryStatus === 'failed').length,
    },
    messages,
  };
};

module.exports = { sendSingleMessage, createCampaign, dispatchCampaign, createAndDispatchBroadcast, processDeliveryStatus, getCampaignReport, listCampaigns: repository.listCampaigns };
