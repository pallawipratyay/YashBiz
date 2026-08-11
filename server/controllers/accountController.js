// ============================================================
//  YashBiz Marketing - Account & Settings Controller
//  Provides handlers for:
//    - Profile management (get/update, avatar upload)
//    - Password management
//    - Company settings (admin)
//    - Notification settings (per-user)
//    - Theme preference (per-user)
//    - User management (admin)
//    - Security (login history, sessions, logout all)
//    - System settings (admin)
// ============================================================

const User = require('../models/User');
const SystemSetting = require('../models/SystemSetting');
const AuditLog = require('../models/AuditLog');
const Session = require('../models/Session');
const LoginHistory = require('../models/LoginHistory');
const { createError } = require('../utils/errorHelper');
const { isStrongPassword, PASSWORD_REQUIREMENTS } = require('../utils/passwordValidation');

const { USER_ROLES } = require('../models/User');

const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  phone: user.phone || '',
  profilePicture: user.profilePicture || '',
  themePreference: user.themePreference || 'light',
  notificationPreferences: user.notificationPreferences || {},
  createdAt: user.createdAt,
});

// ------------------------------------------------------------
// Profile
// ------------------------------------------------------------
const getProfile = async (req, res, next) => {
  try {
    res.json({ status: 'success', data: { user: safeUser(req.user) } });
  } catch (error) { next(error); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;
    const user = await User.findById(req.user._id);

    if (email !== undefined && email.trim() !== '') {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        if (await User.exists({ email: normalizedEmail, _id: { $ne: user._id } })) {
          return next(createError(400, 'Email is already in use'));
        }
        user.email = normalizedEmail;
      }
    }

    if (name !== undefined && name.trim() !== '') user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();

    await user.save();
    const freshUser = await User.findById(user._id);
    res.json({ status: 'success', message: 'Profile updated successfully', data: { user: safeUser(freshUser) } });
  } catch (error) { next(error); }
};

const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) return next(createError(400, 'Please upload an image file'));
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const url = `${baseUrl}/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(req.user._id, { profilePicture: url }, { new: true });
    res.json({ status: 'success', message: 'Profile picture updated', data: { user: safeUser(user) } });
  } catch (error) { next(error); }
};

// ------------------------------------------------------------
// Password
// ------------------------------------------------------------
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (newPassword !== confirmPassword) {
      return next(createError(400, 'New password and confirmation do not match'));
    }
    if (!isStrongPassword(newPassword)) {
      return next(createError(400, PASSWORD_REQUIREMENTS));
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.comparePassword(currentPassword))) {
      return next(createError(400, 'Current password is incorrect'));
    }
    if (currentPassword === newPassword) {
      return next(createError(400, 'New password must be different from the current password'));
    }
    user.password = newPassword;
    await user.save();
    // Terminate all existing sessions so the user must log in again.
    await Session.updateMany({ user: user._id, isActive: true }, { isActive: false });
    res.json({ status: 'success', message: 'Password changed successfully. Please log in again.' });
  } catch (error) { next(error); }
};

// ------------------------------------------------------------
// Company Settings (admin) - stored as SystemSetting keys
// ------------------------------------------------------------
const COMPANY_KEYS = [
  'company.name',
  'company.logo',
  'company.email',
  'company.phone',
  'company.address',
  'company.website',
];

const getCompanySettings = async (req, res, next) => {
  try {
    const settings = await SystemSetting.find({ key: { $in: COMPANY_KEYS } });
    const map = {};
    settings.forEach((s) => { map[s.key] = s.value; });
    res.json({
      status: 'success',
      data: {
        company: {
          name: map['company.name'] || '',
          logo: map['company.logo'] || '',
          email: map['company.email'] || '',
          phone: map['company.phone'] || '',
          address: map['company.address'] || '',
          website: map['company.website'] || '',
        },
      },
    });
  } catch (error) { next(error); }
};

const uploadCompanyLogo = async (req, res, next) => {
  try {
    if (!req.file) return next(createError(400, 'Please upload an image file'));
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const url = `${baseUrl}/uploads/${req.file.filename}`;
    await SystemSetting.findOneAndUpdate(
      { key: 'company.logo' },
      { value: url, description: 'logo', updatedBy: req.user._id },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    const fresh = await getCompanySettingsData();
    res.json({ status: 'success', message: 'Company logo updated', data: { company: fresh } });
  } catch (error) { next(error); }
};

const updateCompanySettings = async (req, res, next) => {
  try {
    const { name, logo, email, phone, address, website } = req.body;
    const values = { 'company.name': name, 'company.logo': logo, 'company.email': email, 'company.phone': phone, 'company.address': address, 'company.website': website };
    for (const key of Object.keys(values)) {
      if (values[key] !== undefined) {
        await SystemSetting.findOneAndUpdate(
          { key },
          { value: String(values[key] ?? ''), description: key.startsWith('company.') ? (key.split('.')[1]) : key, updatedBy: req.user._id },
          { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
      }
    }
    const fresh = await getCompanySettingsData();
    res.json({ status: 'success', message: 'Company settings saved', data: { company: fresh } });
  } catch (error) { next(error); }
};

const getCompanySettingsData = async () => {
  const settings = await SystemSetting.find({ key: { $in: COMPANY_KEYS } });
  const map = {};
  settings.forEach((s) => { map[s.key] = s.value; });
  return {
    name: map['company.name'] || '',
    logo: map['company.logo'] || '',
    email: map['company.email'] || '',
    phone: map['company.phone'] || '',
    address: map['company.address'] || '',
    website: map['company.website'] || '',
  };
};

// ------------------------------------------------------------
// Notification Settings (per-user)
// ------------------------------------------------------------
const getNotificationSettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ status: 'success', data: { notificationPreferences: user.notificationPreferences } });
  } catch (error) { next(error); }
};

const updateNotificationSettings = async (req, res, next) => {
  try {
    const { email, browser, leadAssignment, campaign } = req.body;
    const allowed = ['email', 'browser', 'leadAssignment', 'campaign'];
    const updates = {};
    for (const key of allowed) {
      if (typeof req.body[key] === 'boolean') updates[key] = req.body[key];
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { 'notificationPreferences.email': updates.email ?? undefined, 'notificationPreferences.browser': updates.browser ?? undefined, 'notificationPreferences.leadAssignment': updates.leadAssignment ?? undefined, 'notificationPreferences.campaign': updates.campaign ?? undefined } },
      { new: true }
    );
    res.json({ status: 'success', message: 'Notification settings saved', data: { notificationPreferences: user.notificationPreferences } });
  } catch (error) { next(error); }
};

// ------------------------------------------------------------
// Theme preference (per-user)
// ------------------------------------------------------------
const getThemePreference = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ status: 'success', data: { theme: user.themePreference || 'light' } });
  } catch (error) { next(error); }
};

const updateThemePreference = async (req, res, next) => {
  try {
    const { theme } = req.body;
    if (!['light', 'dark'].includes(theme)) return next(createError(400, 'Theme must be light or dark'));
    const user = await User.findByIdAndUpdate(req.user._id, { themePreference: theme }, { new: true });
    res.json({ status: 'success', message: 'Theme preference saved', data: { theme: user.themePreference } });
  } catch (error) { next(error); }
};

// ------------------------------------------------------------
// System Settings (admin) - stored as SystemSetting keys
// ------------------------------------------------------------
const SYSTEM_KEYS = [
  'system.currency',
  'system.timezone',
  'system.dateFormat',
  'system.defaultLeadStatus',
  'system.defaultCampaignStatus',
];

const getSystemSettings = async (req, res, next) => {
  try {
    const settings = await SystemSetting.find({ key: { $in: SYSTEM_KEYS } });
    const map = {};
    settings.forEach((s) => { map[s.key.split('.')[1]] = s.value; });
    res.json({
      status: 'success',
      data: {
        system: {
          currency: map.currency || 'USD',
          timezone: map.timezone || 'UTC',
          dateFormat: map.dateFormat || 'MM/DD/YYYY',
          defaultLeadStatus: map.defaultLeadStatus || 'new',
          defaultCampaignStatus: map.defaultCampaignStatus || 'draft',
        },
      },
    });
  } catch (error) { next(error); }
};

const updateSystemSettings = async (req, res, next) => {
  try {
    const { currency, timezone, dateFormat, defaultLeadStatus, defaultCampaignStatus } = req.body;
    const values = { 'system.currency': currency, 'system.timezone': timezone, 'system.dateFormat': dateFormat, 'system.defaultLeadStatus': defaultLeadStatus, 'system.defaultCampaignStatus': defaultCampaignStatus };
    for (const key of Object.keys(values)) {
      if (values[key] !== undefined) {
        await SystemSetting.findOneAndUpdate(
          { key },
          { value: values[key], description: key.split('.')[1], updatedBy: req.user._id },
          { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
      }
    }
    const map = {};
    const settings = await SystemSetting.find({ key: { $in: SYSTEM_KEYS } });
    settings.forEach((s) => { map[s.key.split('.')[1]] = s.value; });
    res.json({
      status: 'success',
      message: 'System settings saved',
      data: {
        system: {
          currency: map.currency || 'USD',
          timezone: map.timezone || 'UTC',
          dateFormat: map.dateFormat || 'MM/DD/YYYY',
          defaultLeadStatus: map.defaultLeadStatus || 'new',
          defaultCampaignStatus: map.defaultCampaignStatus || 'draft',
        },
      },
    });
  } catch (error) { next(error); }
};

// ------------------------------------------------------------
// User Management (admin)
// ------------------------------------------------------------
const NON_ADMIN_ROLES = ['hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'];

const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ status: 'success', data: { users: users.map(safeUser) } });
  } catch (error) { next(error); }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, isActive, phone } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    if (role === 'admin') {
      return next(createError(403, 'Only one Admin account is allowed. Cannot create additional Admin users.'));
    }
    if (!NON_ADMIN_ROLES.includes(role) && role !== undefined) {
      return next(createError(400, `Role must be one of: ${NON_ADMIN_ROLES.join(', ')}`));
    }
    if (await User.exists({ email: normalizedEmail })) {
      return next(createError(409, 'An account already exists with this email address.'));
    }
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: role || 'employee',
      isActive: isActive !== undefined ? isActive : true,
      phone: phone || '',
    });
    res.status(201).json({ status: 'success', message: 'User created successfully', data: { user: safeUser(user) } });
  } catch (error) { next(error); }
};

const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, isActive, phone } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return next(createError(404, 'User not found'));

    if (email !== undefined && email.trim() !== '') {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        if (await User.exists({ email: normalizedEmail, _id: { $ne: user._id } })) {
          return next(createError(400, 'Email is already in use'));
        }
        user.email = normalizedEmail;
      }
    }
    if (name !== undefined && name.trim() !== '') user.name = name.trim();
    if (role !== undefined) {
      if (role === 'admin') {
        return next(createError(403, 'Cannot promote a user to Admin. Only one Admin account is allowed in the system.'));
      }
      if (user.role === 'admin' && role !== 'admin') {
        return next(createError(403, 'Cannot demote the sole Admin account.'));
      }
      if (!NON_ADMIN_ROLES.includes(role)) {
        return next(createError(400, `Role must be one of: ${NON_ADMIN_ROLES.join(', ')}`));
      }
      user.role = role;
    }
    if (typeof isActive === 'boolean') {
      if (String(user._id) === String(req.user._id) && isActive === false) {
        return next(createError(400, 'You cannot deactivate your own account'));
      }
      if (user.role === 'admin' && isActive === false) {
        return next(createError(403, 'You cannot deactivate the sole Admin account.'));
      }
      user.isActive = isActive;
    }
    if (phone !== undefined) user.phone = phone.trim();

    await user.save();
    res.json({ status: 'success', message: 'User updated successfully', data: { user: safeUser(user) } });
  } catch (error) { next(error); }
};

const deleteUser = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return next(createError(400, 'You cannot delete your own account'));
    }
    const user = await User.findById(req.params.id);
    if (!user) return next(createError(404, 'User not found'));
    if (user.role === 'admin') {
      return next(createError(403, 'Cannot delete the sole Admin account.'));
    }
    await User.findByIdAndDelete(req.params.id);
    await Session.updateMany({ user: user._id }, { isActive: false });
    res.json({ status: 'success', message: 'User deleted successfully' });
  } catch (error) { next(error); }
};

const updateUserRole = async (req, res, next) => {
  try {
    if (!NON_ADMIN_ROLES.includes(req.body.role) && req.body.role !== 'admin') {
      return next(createError(400, `Role must be one of: ${NON_ADMIN_ROLES.join(', ')}`));
    }
    if (req.body.role === 'admin') {
      return next(createError(403, 'Cannot promote a user to Admin. Only one Admin account is allowed in the system.'));
    }
    if (req.body.isActive !== undefined && typeof req.body.isActive !== 'boolean') {
      return next(createError(400, 'isActive must be a boolean'));
    }
    const existing = await User.findById(req.params.id);
    if (!existing) return next(createError(404, 'User not found'));
    if (existing.role === 'admin' && req.body.role !== 'admin') {
      return next(createError(403, 'Cannot demote the sole Admin account.'));
    }
    if (existing.role === 'admin' && req.body.isActive === false) {
      return next(createError(403, 'You cannot deactivate the sole Admin account.'));
    }
    if (String(req.user._id) === req.params.id && req.body.isActive === false) {
      return next(createError(400, 'You cannot deactivate your own account'));
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role, ...(req.body.isActive !== undefined ? { isActive: req.body.isActive } : {}) },
      { new: true, runValidators: true }
    ).select('-password');
    res.json({ status: 'success', message: 'User role updated', data: { user: safeUser(user) } });
  } catch (error) { next(error); }
};

// ------------------------------------------------------------
// Security
// ------------------------------------------------------------
const getLoginHistory = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' && req.query.userId ? { user: req.query.userId } : { user: req.user._id };
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const logs = await LoginHistory.find(query)
      .populate('user', 'name email')
      .sort({ loginAt: -1 })
      .limit(limit);
    res.json({ status: 'success', data: { loginHistory: logs } });
  } catch (error) { next(error); }
};

const getSessions = async (req, res, next) => {
  try {
    const sessions = await Session.find({ user: req.user._id, isActive: true }).sort({ lastActiveAt: -1 });
    res.json({ status: 'success', data: { sessions } });
  } catch (error) { next(error); }
};

const revokeSession = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session || String(session.user) !== String(req.user._id)) {
      return next(createError(404, 'Session not found'));
    }
    session.isActive = false;
    await session.save();
    res.json({ status: 'success', message: 'Session revoked' });
  } catch (error) { next(error); }
};

const logoutAllSessions = async (req, res, next) => {
  try {
    await Session.updateMany({ user: req.user._id, isActive: true }, { isActive: false });
    res.json({ status: 'success', message: 'Logged out from all devices' });
  } catch (error) { next(error); }
};

// ------------------------------------------------------------
// General settings (legacy) & audit logs
// ------------------------------------------------------------
const getSettings = async (req, res, next) => {
  try {
    const settings = await SystemSetting.find().sort({ key: 1 });
    res.json({ status: 'success', data: { settings } });
  } catch (error) { next(error); }
};

const updateSetting = async (req, res, next) => {
  try {
    const { key, value, description } = req.body;
    const setting = await SystemSetting.findOneAndUpdate(
      { key },
      { value, description, updatedBy: req.user._id },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json({ status: 'success', data: { setting } });
  } catch (error) { next(error); }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find().populate('actor', 'name email role').sort({ createdAt: -1 }).limit(500);
    res.json({ status: 'success', data: { logs } });
  } catch (error) { next(error); }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
getCompanySettings,
  updateCompanySettings,
  uploadCompanyLogo,
  getNotificationSettings,
  updateNotificationSettings,
  getThemePreference,
  updateThemePreference,
  getSystemSettings,
  updateSystemSettings,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  updateUserRole,
  getLoginHistory,
  getSessions,
  revokeSession,
  logoutAllSessions,
  getSettings,
  updateSetting,
  getAuditLogs,
};
