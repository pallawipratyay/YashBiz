const express = require('express');
const router = express.Router();
const controller = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateReportQuery, validateReportExport } = require('../middleware/validationMiddleware');

router.use(protect, authorize('admin', 'sales_manager', 'marketing_manager', 'accountant'));
router.get('/daily', validateReportQuery, controller.getDailySalesReport);
router.get('/sales', validateReportQuery, controller.getSalesReport);
router.get('/revenue', validateReportQuery, controller.getRevenueReport);
router.get('/customers', validateReportQuery, controller.getCustomerReport);
router.get('/leads', validateReportQuery, controller.getLeadReport);
router.get('/campaigns', validateReportQuery, controller.getCampaignPerformanceReport);
router.get('/monthly', validateReportQuery, controller.getMonthlyAnalytics);
router.get('/export', validateReportExport, controller.exportReport);

module.exports = router;
