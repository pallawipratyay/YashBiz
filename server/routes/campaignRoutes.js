const express = require('express');
const router = express.Router();
const controller = require('../controllers/campaignController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateCampaign, validateCampaignQuery } = require('../middleware/validationMiddleware');
const { audit } = require('../utils/auditLogger');

router.use(protect, authorize('admin', 'marketing_manager'));
router.get('/analytics', controller.getCampaignAnalytics);
router.route('/').get(validateCampaignQuery, controller.getCampaigns).post(validateCampaign, audit('campaign.create', 'campaign'), controller.createCampaign);
router.route('/:id').get(controller.getCampaign).put(validateCampaign, audit('campaign.update', 'campaign'), controller.updateCampaign).delete(audit('campaign.delete', 'campaign'), controller.deleteCampaign);

module.exports = router;
