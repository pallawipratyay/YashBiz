const crypto = require('crypto');
const User = require('../models/User');
const Session = require('../models/Session');
const LoginHistory = require('../models/LoginHistory');
const generateToken = require('../utils/generateToken');
const { createError } = require('../utils/errorHelper');
const { sendPasswordResetEmail } = require('../services/emailService');

const userPayload = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive, phone: user.phone, profilePicture: user.profilePicture, themePreference: user.themePreference, notificationPreferences: user.notificationPreferences, createdAt: user.createdAt });

const deviceInfo = (req) => ({
  ipAddress: req.ip || req.connection?.remoteAddress || '',
  userAgent: req.get('user-agent') || '',
});

// Creates a Session record and returns the signed token + session.
const createSession = async (user, req) => {
  const { token, tokenId } = generateToken(user);
  await Session.create({
    user: user._id,
    tokenId,
    ...deviceInfo(req),
    expiresAt: new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)),
  });
  return token;
};

const recordLogin = (user, req, success) => {
  LoginHistory.create({
    user: user?._id || null,
    email: user?.email || (req.body && req.body.email ? String(req.body.email).toLowerCase() : ''),
    ...deviceInfo(req),
    success,
  }).catch(() => {});
  return null;
};

const sendTokenResponse = async (res, user, statusCode, message, req) => {
  const token = await createSession(user, req);
  res.status(statusCode).json({ status: 'success', message, token, data: { user: userPayload(user) } });
};

const register = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    if (await User.exists({ email })) return next(createError(409, 'An account already exists with this email address.'));
    const user = await User.create({ name: req.body.name.trim(), email, password: req.body.password, role: req.body.role || 'employee' });
    recordLogin(user, req, true);
    await sendTokenResponse(res, user, 201, 'User registered successfully.', req);
  } catch (error) { next(error); }
};

const adminExists = async (req, res, next) => {
  try {
    const exists = Boolean(await User.exists({ role: 'admin' }));
    res.status(200).json({ status: 'success', exists });
  } catch (error) { next(error); }
};

const setupAdmin = async (req, res, next) => {
  try {
    if (await User.exists({ role: 'admin' })) {
      return next(createError(409, 'Admin account already exists. Only one Admin is allowed.'));
    }
    const email = req.body.email.trim().toLowerCase();
    if (await User.exists({ email })) return next(createError(409, 'An account already exists with this email address.'));
    const user = await User.create({
      name: req.body.name.trim(), email, password: req.body.password, role: 'admin', isActive: true, isInitialAdmin: true,
    });
    res.status(201).json({ status: 'success', message: 'Admin account created successfully. Please login.', data: { user: userPayload(user) } });
  } catch (error) {
    // The preliminary exists() check handles normal requests. These unique
    // index errors cover concurrent setup requests atomically and preserve
    // the public conflict response specified for both index variants.
    if (error?.code === 11000 && (error?.keyPattern?.isInitialAdmin || error?.keyPattern?.role)) {
      return next(createError(409, 'Admin account already exists. Only one Admin is allowed.'));
    }
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(req.body.password))) {
      recordLogin(user, req, false);
      return next(createError(401, 'Invalid email or password.'));
    }
    if (!user.isActive) return next(createError(403, 'This account is deactivated. Contact an administrator.'));
    recordLogin(user, req, true);
    await sendTokenResponse(res, user, 200, 'Login successful.', req);
  } catch (error) { next(error); }
};

const logout = async (req, res, next) => {
  try {
    // JWTs are otherwise stateless. Marking the verified token's session
    // inactive makes this logout effective immediately on the backend too.
    if (req.auth?.tokenId) {
      await Session.updateOne(
        { tokenId: req.auth.tokenId, user: req.user._id },
        { isActive: false }
      );
    }
    res.status(204).send();
  } catch (error) { next(error); }
};

const forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.trim().toLowerCase() }).select('+resetPasswordToken +resetPasswordExpire');
    if (user) {
      const token = user.createPasswordResetToken();
      await user.save({ validateBeforeSave: false });
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      const resetUrl = `${clientUrl.replace(/\/$/, '')}/reset-password?token=${token}`;
      try {
        await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
      } catch (error) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });
        return next(createError(500, 'Unable to send password reset instructions. Please try again later.'));
      }
    }
    res.status(200).json({ status: 'success', message: 'If an account exists for that email, password reset instructions have been sent.' });
  } catch (error) { next(error); }
};

const resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const user = await User.findOne({ resetPasswordToken: hashedToken, resetPasswordExpire: { $gt: new Date() } }).select('+password +resetPasswordToken +resetPasswordExpire');
if (!user) return next(createError(400, 'Reset token is invalid or has expired.'));
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    // Invalidate any existing sessions so the new password must be used.
    await Session.updateMany({ user: user._id, isActive: true }, { isActive: false });
    await sendTokenResponse(res, user, 200, 'Password reset successful.', req);
  } catch (error) { next(error); }
};

const getMe = (req, res) => res.status(200).json({ status: 'success', data: { user: userPayload(req.user) } });

module.exports = { register, adminExists, setupAdmin, login, logout, forgotPassword, resetPassword, getMe };
