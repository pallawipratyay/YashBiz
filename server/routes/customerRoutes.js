// ============================================================
//  YashBiz Marketing - Customer Routes
//  Defines the API endpoints for the customer management module.
//
//  Protected endpoints (require a valid JWT + a permitted role):
//    GET    /api/customers          -> list (search, filter, pagination)
//    GET    /api/customers/:id      -> view single customer
//    POST   /api/customers          -> add customer
//    PUT    /api/customers/:id      -> edit customer
//    DELETE /api/customers/:id      -> delete customer (admin/manager only)
//
//  Customer management roles: admin, manager, sales, marketing, user
//  Delete roles:              admin, manager
// ============================================================

const express = require('express');
const router = express.Router();

// Import controllers
const {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  addCustomerNote,
  deleteCustomerNote,
} = require('../controllers/customerController');

// Import middleware
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateCustomer,
  validateCustomerQuery,
} = require('../middleware/validationMiddleware');

// ------------------------------------------------------------
// All customer routes require a valid JWT (protect).
// Customer management roles: admin, manager, sales, marketing, user.
// ------------------------------------------------------------
const customerManageRoles = ['admin', 'sales_manager', 'sales_executive', 'marketing_manager'];

// List customers (with search, filter, pagination) + create
router
  .route('/')
  .get(protect, authorize(...customerManageRoles), validateCustomerQuery, getCustomers)
  .post(protect, authorize(...customerManageRoles), validateCustomer, createCustomer);

// Add a customer note
router.post('/:id/notes', protect, authorize(...customerManageRoles), addCustomerNote);

// View single customer
router.get('/:id', protect, authorize(...customerManageRoles), getCustomerById);

// Edit customer
router.put('/:id', protect, authorize(...customerManageRoles), validateCustomer, updateCustomer);

// Delete customer note + delete customer (admin/manager only)
router.delete('/:id/notes/:noteId', protect, authorize('admin', 'sales_manager'), deleteCustomerNote);
router.delete('/:id', protect, authorize('admin', 'sales_manager'), deleteCustomer);

module.exports = router;
