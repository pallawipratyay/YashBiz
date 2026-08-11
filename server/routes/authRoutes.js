const express = require('express');
const { register, adminExists, setupAdmin, login, logout, forgotPassword, resetPassword, getMe } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRegister, validateLogin, validateSetupAdmin, validateForgotPassword, validateResetPassword } = require('../middleware/authValidationMiddleware');

const router = express.Router();

router.post('/register', validateRegister, register);
router.get('/admin-exists', adminExists);
router.post('/setup-admin', validateSetupAdmin, setupAdmin);
router.post('/login', validateLogin, login);
router.post('/forgot-password', validateForgotPassword, forgotPassword);
router.post('/reset-password', validateResetPassword, resetPassword);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

router.get('/admin', protect, authorize('admin'), (req, res) => res.status(200).json({ status: 'success', data: { user: req.user.name, role: req.user.role } }));

module.exports = router;
