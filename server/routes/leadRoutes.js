const express = require('express');
const router = express.Router();
const {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  assignEmployee,
  addLeadNote,
  deleteLead,
  getAssignableEmployees,
} = require('../controllers/leadController');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateLead,
  validateLeadQuery,
  validateLeadAssignment,
  validateLeadNote,
} = require('../middleware/validationMiddleware');

router.use(protect);

const leadRoles = ['admin', 'sales_manager', 'sales_executive', 'marketing_manager'];
router.route('/').get(authorize(...leadRoles), validateLeadQuery, getLeads).post(authorize(...leadRoles), validateLead, createLead);
router.get('/assignable-employees', authorize('admin', 'sales_manager', 'hr'), getAssignableEmployees);
router.patch('/:id/assign', authorize('admin', 'sales_manager'), validateLeadAssignment, assignEmployee);
router.post('/:id/notes', authorize(...leadRoles), validateLeadNote, addLeadNote);
router.route('/:id').get(authorize(...leadRoles), getLeadById).put(authorize(...leadRoles), validateLead, updateLead).delete(authorize('admin', 'sales_manager'), deleteLead);

module.exports = router;
