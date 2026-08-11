const express = require('express');
const router = express.Router();
const controller = require('../controllers/whatsAppMarketingController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateWhatsAppMessage, validateWhatsAppCampaign, validateWhatsAppBroadcast } = require('../middleware/validationMiddleware');

// Meta calls these endpoints directly, so they intentionally remain public.
router.get('/webhook', controller.verifyWebhook);
router.post('/webhook', controller.receiveWebhook);

router.use(protect, authorize('admin'));
router.post('/messages/send', validateWhatsAppMessage, controller.sendMessage);
router.get('/campaigns', controller.getCampaigns);
router.post('/campaigns', validateWhatsAppCampaign, controller.createCampaign);
router.post('/campaigns/broadcast', validateWhatsAppCampaign, validateWhatsAppBroadcast, controller.sendBroadcast);
router.post('/campaigns/:id/send', validateWhatsAppBroadcast, controller.dispatchCampaign);
router.get('/campaigns/:id/report', controller.getCampaignReport);

module.exports = router;
