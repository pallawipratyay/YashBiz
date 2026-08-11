const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const controller = require('../controllers/accountController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { audit } = require('../utils/auditLogger');
const {
  validateProfile,
  validateChangePassword,
  validateCompanySettings,
  validateCreateUser,
  validateUpdateUser,
  validateSystemSettings,
} = require('../middleware/validationMiddleware');

// Multer config for avatar uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${req.user._id}-${Date.now()}${ext}`);
  },
});
const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Only image files (jpg, jpeg, png, webp, gif) are allowed'));
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

router.use(protect);

// Profile
router.route('/profile').get(controller.getProfile).put(audit('profile.update', 'user'), validateProfile, controller.updateProfile);
router.post('/profile/avatar', audit('profile.avatar', 'user'), upload.single('avatar'), controller.uploadAvatar);

// Password
router.put('/password', audit('password.change', 'user'), validateChangePassword, controller.changePassword);

// Notification settings (per-user)
router.get('/notifications', controller.getNotificationSettings);
router.put('/notifications', audit('notifications.update', 'user'), controller.updateNotificationSettings);

// Theme preference (per-user)
router.get('/theme', controller.getThemePreference);
router.put('/theme', audit('theme.update', 'user'), controller.updateThemePreference);

// Company settings (admin)
router.get('/company', authorize('admin'), controller.getCompanySettings);
router.post('/company/logo', authorize('admin'), audit('company.logo', 'company'), upload.single('logo'), controller.uploadCompanyLogo);
router.put('/company', authorize('admin'), audit('company.update', 'company'), validateCompanySettings, controller.updateCompanySettings);

// System settings (admin)
router.get('/system', authorize('admin'), controller.getSystemSettings);
router.put('/system', authorize('admin'), audit('system.update', 'system'), validateSystemSettings, controller.updateSystemSettings);

// User management (admin)
router.get('/users', authorize('admin'), controller.listUsers);
router.post('/users', authorize('admin'), audit('user.create', 'user'), validateCreateUser, controller.createUser);
router.put('/users/:id', authorize('admin'), audit('user.update', 'user'), validateUpdateUser, controller.updateUser);
router.delete('/users/:id', authorize('admin'), audit('user.delete', 'user'), controller.deleteUser);
router.patch('/users/:id/role', authorize('admin'), audit('role.update', 'user'), controller.updateUserRole);

// Security
router.get('/security/login-history', controller.getLoginHistory);
router.get('/security/sessions', controller.getSessions);
router.delete('/security/sessions/:id', audit('session.revoke', 'session'), controller.revokeSession);
router.post('/security/logout-all', audit('session.logoutAll', 'session'), controller.logoutAllSessions);

// General settings (legacy) & audit logs
router.route('/settings').get(authorize('admin')).put(authorize('admin'), audit('settings.update', 'settings'), controller.updateSetting);
router.get('/audit-logs', authorize('admin'), controller.getAuditLogs);

module.exports = router;
