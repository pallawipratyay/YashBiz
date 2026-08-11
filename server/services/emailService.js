const nodemailer = require('nodemailer');
const EmailCampaign = require('../models/EmailCampaign');

let transporter;

const getTransporter = () => {
  if (!transporter) {
    if (!process.env.SMTP_HOST || !process.env.SMTP_PORT || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD || !process.env.EMAIL_FROM) {
      throw new Error('SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and EMAIL_FROM must be configured');
    }
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
  }
  return transporter;
};

const renderTemplate = (content, recipient) => content.replace(/{{\s*([\w.-]+)\s*}}/g, (_, key) => {
  if (key === 'email') return recipient.email;
  if (key === 'name') return recipient.name || '';
  return recipient.variables?.get?.(key) ?? recipient.variables?.[key] ?? '';
});

// Claims an eligible campaign before delivering it, so multiple server
// instances cannot send the same scheduled campaign at the same time.
const sendCampaign = async (campaignId) => {
  const mailer = getTransporter();
  const campaign = await EmailCampaign.findOneAndUpdate(
    { _id: campaignId, status: { $in: ['draft', 'scheduled'] } },
    { $set: { status: 'processing' } },
    { new: true }
  );
  if (!campaign) return null;

  let sent = 0;
  let failed = 0;
  for (const recipient of campaign.recipients) {
    try {
      await mailer.sendMail({
        from: process.env.EMAIL_FROM,
        to: recipient.email,
        subject: renderTemplate(campaign.subject, recipient),
        html: renderTemplate(campaign.html, recipient),
      });
      recipient.status = 'sent';
      recipient.sentAt = new Date();
      recipient.error = null;
      sent += 1;
    } catch (error) {
      recipient.status = 'failed';
      recipient.error = error.message.slice(0, 500);
      failed += 1;
    }
  }
  campaign.status = failed === 0 ? 'sent' : sent === 0 ? 'failed' : 'partially_failed';
  campaign.sentAt = new Date();
  await campaign.save();
  return campaign;
};

const sendDueCampaigns = async () => {
  const dueCampaigns = await EmailCampaign.find({ status: 'scheduled', scheduledAt: { $lte: new Date() } }).select('_id');
  for (const campaign of dueCampaigns) await sendCampaign(campaign._id);
};

const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  const mailer = getTransporter();
  await mailer.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: 'Reset your YashBiz Marketing password',
    text: `Hello ${name},\n\nReset your password using this link (valid for 15 minutes): ${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hello ${name},</p><p>Reset your password using the link below. It expires in 15 minutes.</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
};

module.exports = { sendCampaign, sendDueCampaigns, sendPasswordResetEmail };
