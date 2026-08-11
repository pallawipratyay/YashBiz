// ============================================================
//  YashBiz Marketing - Dashboard Routes
//  Defines the API endpoints for the admin dashboard module.
//
//  Protected endpoints (require a valid JWT + admin role):
//    GET /api/dashboard              -> aggregate dashboard statistics
//    GET /api/dashboard/todays-tasks -> open tasks due today
// ============================================================

const express = require('express');
const router = express.Router();

// Import controllers
const {
  getDashboardStats,
  getTodaysTasks,
} = require('../controllers/dashboardController');

// Import middleware
const { protect, authorize } = require('../middleware/authMiddleware');

// ------------------------------------------------------------
// Protected dashboard routes
// ------------------------------------------------------------
router.get('/', protect, authorize('admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'), getDashboardStats);
router.get('/todays-tasks', protect, authorize('admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'), getTodaysTasks);

module.exports = router;
