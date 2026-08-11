const express = require('express');
const router = express.Router();
const controller = require('../controllers/emailMarketingController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateEmailTemplate, validateEmailCampaign, validateSchedule } = require('../middleware/validationMiddleware');

router.use(protect, authorize('admin'));
router.route('/templates').get(controller.getTemplates).post(validateEmailTemplate, controller.createTemplate);
router.route('/templates/:id').get(controller.getTemplateById).put(validateEmailTemplate, controller.updateTemplate).delete(controller.deleteTemplate);
router.get('/campaigns', controller.getCampaigns);
router.post('/campaigns/send', validateEmailCampaign, controller.sendBulkEmail);
router.post('/campaigns/schedule', validateEmailCampaign, validateSchedule, controller.scheduleBulkEmail);
router.get('/campaigns/:id/report', controller.getCampaignReport);

module.exports = router;
