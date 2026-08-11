const crypto = require('crypto');
const service = require('../services/whatsAppMarketingService');
const { createError } = require('../utils/errorHelper');

const sendMessage = async (req, res, next) => {
  try {
    const message = await service.sendSingleMessage({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ status: 'success', message: 'WhatsApp message queued successfully', data: { message } });
  } catch (error) { next(error); }
};

const createCampaign = async (req, res, next) => {
  try {
    const campaign = await service.createCampaign({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ status: 'success', message: 'WhatsApp campaign created successfully', data: { campaign } });
  } catch (error) { next(error); }
};

const sendBroadcast = async (req, res, next) => {
  try {
    const campaign = await service.createAndDispatchBroadcast({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ status: 'success', message: 'WhatsApp broadcast processed', data: { campaign } });
  } catch (error) { next(error); }
};

const dispatchCampaign = async (req, res, next) => {
  try {
    const campaign = await service.dispatchCampaign(req.params.id, req.body.recipients, req.user._id);
    res.status(200).json({ status: 'success', message: 'WhatsApp campaign processed', data: { campaign } });
  } catch (error) { next(error); }
};

const getCampaigns = async (req, res, next) => {
  try {
    const campaigns = await service.listCampaigns();
    res.status(200).json({ status: 'success', message: 'WhatsApp campaigns retrieved successfully', data: { campaigns } });
  } catch (error) { next(error); }
};

const getCampaignReport = async (req, res, next) => {
  try {
    const report = await service.getCampaignReport(req.params.id);
    res.status(200).json({ status: 'success', message: 'WhatsApp campaign report retrieved successfully', data: { report } });
  } catch (error) { next(error); }
};

const verifyWebhook = (req, res) => {
  if (req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
    return res.status(200).send(req.query['hub.challenge']);
  }
  return res.sendStatus(403);
};

const receiveWebhook = async (req, res, next) => {
  try {
    if (process.env.WHATSAPP_APP_SECRET) {
      const signature = req.get('x-hub-signature-256');
      const expected = `sha256=${crypto.createHmac('sha256', process.env.WHATSAPP_APP_SECRET).update(req.rawBody || Buffer.from('')).digest('hex')}`;
      if (!signature || signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return next(createError(403, 'Invalid WhatsApp webhook signature'));
    }
    const statuses = req.body.entry?.flatMap((entry) => entry.changes || []).flatMap((change) => change.value?.statuses || []) || [];
    await Promise.all(statuses.map(service.processDeliveryStatus));
    res.sendStatus(200);
  } catch (error) { next(error); }
};

module.exports = { sendMessage, createCampaign, sendBroadcast, dispatchCampaign, getCampaigns, getCampaignReport, verifyWebhook, receiveWebhook };
