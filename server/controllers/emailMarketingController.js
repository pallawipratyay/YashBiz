const EmailTemplate = require('../models/EmailTemplate');
const EmailCampaign = require('../models/EmailCampaign');
const { sendCampaign } = require('../services/emailService');
const { createError } = require('../utils/errorHelper');

const normalizeRecipients = (recipients) => recipients.map((recipient) => (
  typeof recipient === 'string'
    ? { email: recipient }
    : { email: recipient.email, name: recipient.name, variables: recipient.variables || {} }
));

const resolveEmailContent = async (body) => {
  if (body.templateId) {
    const template = await EmailTemplate.findById(body.templateId);
    if (!template) throw createError(404, 'Email template not found');
    return { subject: body.subject || template.subject, html: body.html || template.html, template: template._id };
  }
  return { subject: body.subject, html: body.html, template: null };
};

// Template CRUD
const getTemplates = async (req, res, next) => {
  try {
    const templates = await EmailTemplate.find().sort({ updatedAt: -1 }).populate('createdBy', 'name email');
    res.status(200).json({ status: 'success', message: 'Email templates retrieved successfully', data: { templates } });
  } catch (error) { next(error); }
};
const getTemplateById = async (req, res, next) => {
  try {
    const template = await EmailTemplate.findById(req.params.id);
    if (!template) return next(createError(404, 'Email template not found'));
    res.status(200).json({ status: 'success', message: 'Email template retrieved successfully', data: { template } });
  } catch (error) { next(error); }
};
const createTemplate = async (req, res, next) => {
  try {
    const template = await EmailTemplate.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ status: 'success', message: 'Email template created successfully', data: { template } });
  } catch (error) { next(error); }
};
const updateTemplate = async (req, res, next) => {
  try {
    const template = await EmailTemplate.findById(req.params.id);
    if (!template) return next(createError(404, 'Email template not found'));
    for (const key of ['name', 'subject', 'html', 'description']) if (req.body[key] !== undefined) template[key] = req.body[key];
    await template.save();
    res.status(200).json({ status: 'success', message: 'Email template updated successfully', data: { template } });
  } catch (error) { next(error); }
};
const deleteTemplate = async (req, res, next) => {
  try {
    const template = await EmailTemplate.findById(req.params.id);
    if (!template) return next(createError(404, 'Email template not found'));
    await template.deleteOne();
    res.status(200).json({ status: 'success', message: 'Email template deleted successfully', data: {} });
  } catch (error) { next(error); }
};

// POST /api/email/campaigns/send
const sendBulkEmail = async (req, res, next) => {
  try {
    const content = await resolveEmailContent(req.body);
    const campaign = await EmailCampaign.create({
      name: req.body.name,
      ...content,
      recipients: normalizeRecipients(req.body.recipients),
      createdBy: req.user._id,
      status: 'draft',
    });
    const sentCampaign = await sendCampaign(campaign._id);
    res.status(201).json({ status: 'success', message: 'Bulk email campaign processed', data: { campaign: sentCampaign } });
  } catch (error) { next(error); }
};

// POST /api/email/campaigns/schedule
const scheduleBulkEmail = async (req, res, next) => {
  try {
    const content = await resolveEmailContent(req.body);
    const campaign = await EmailCampaign.create({
      name: req.body.name,
      ...content,
      recipients: normalizeRecipients(req.body.recipients),
      scheduledAt: req.body.scheduledAt,
      createdBy: req.user._id,
      status: 'scheduled',
    });
    res.status(201).json({ status: 'success', message: 'Email campaign scheduled successfully', data: { campaign } });
  } catch (error) { next(error); }
};

const getCampaigns = async (req, res, next) => {
  try {
    const campaigns = await EmailCampaign.find().select('-recipients').sort({ createdAt: -1 }).populate('template', 'name').populate('createdBy', 'name email');
    res.status(200).json({ status: 'success', message: 'Email campaigns retrieved successfully', data: { campaigns } });
  } catch (error) { next(error); }
};

// GET /api/email/campaigns/:id/report
const getCampaignReport = async (req, res, next) => {
  try {
    const campaign = await EmailCampaign.findById(req.params.id).populate('template', 'name');
    if (!campaign) return next(createError(404, 'Email campaign not found'));
    const recipients = campaign.recipients.map((recipient) => recipient.toObject());
    const report = {
      campaign: { id: campaign._id, name: campaign.name, status: campaign.status, scheduledAt: campaign.scheduledAt, sentAt: campaign.sentAt },
      totals: {
        recipients: recipients.length,
        sent: recipients.filter((recipient) => recipient.status === 'sent').length,
        failed: recipients.filter((recipient) => recipient.status === 'failed').length,
        pending: recipients.filter((recipient) => recipient.status === 'pending').length,
      },
      recipients,
    };
    res.status(200).json({ status: 'success', message: 'Campaign report retrieved successfully', data: { report } });
  } catch (error) { next(error); }
};

module.exports = { getTemplates, getTemplateById, createTemplate, updateTemplate, deleteTemplate, sendBulkEmail, scheduleBulkEmail, getCampaigns, getCampaignReport };
