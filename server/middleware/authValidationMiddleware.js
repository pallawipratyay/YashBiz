const { createError } = require('../utils/errorHelper');
const { isStrongPassword, PASSWORD_REQUIREMENTS } = require('../utils/passwordValidation');
const { ROLES } = require('../utils/roles');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const string = (value) => typeof value === 'string';
const PUBLIC_REGISTRATION_ROLES = ROLES.filter((role) => role !== 'admin');

const validateRegister = (req, res, next) => {
  const { name, email, password, confirmPassword, role = 'employee' } = req.body;
  if (!string(name) || name.trim().length < 2 || name.trim().length > 100) return next(createError(400, 'Name must be between 2 and 100 characters.'));
  if (!string(email) || !EMAIL_REGEX.test(email)) return next(createError(400, 'Please provide a valid email address.'));
  if (!isStrongPassword(password)) return next(createError(400, PASSWORD_REQUIREMENTS));
  if (confirmPassword !== undefined && confirmPassword !== password) return next(createError(400, 'Password and confirmation do not match.'));
  if (!PUBLIC_REGISTRATION_ROLES.includes(role)) return next(createError(400, 'The selected account type is not available for public registration.'));
  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  if (!string(email) || !EMAIL_REGEX.test(email) || !string(password) || !password) return next(createError(400, 'Please provide a valid email address and password.'));
  next();
};

const validateSetupAdmin = (req, res, next) => {
  const { name, email, password, confirmPassword } = req.body;
  if (!string(name) || name.trim().length < 2 || name.trim().length > 100) return next(createError(400, 'Name must be between 2 and 100 characters.'));
  if (!string(email) || !EMAIL_REGEX.test(email)) return next(createError(400, 'Please provide a valid email address.'));
  if (!isStrongPassword(password)) return next(createError(400, PASSWORD_REQUIREMENTS));
  if (confirmPassword !== undefined && (!string(confirmPassword) || confirmPassword !== password)) return next(createError(400, 'Password and confirmation do not match.'));
  next();
};

const validateForgotPassword = (req, res, next) => {
  if (!string(req.body.email) || !EMAIL_REGEX.test(req.body.email)) return next(createError(400, 'Please provide a valid email address.'));
  next();
};

const validateResetPassword = (req, res, next) => {
  const { token, password } = req.body;
  if (!string(token) || token.length < 32) return next(createError(400, 'Reset token is invalid or missing.'));
  if (!isStrongPassword(password)) return next(createError(400, PASSWORD_REQUIREMENTS));
  next();
};

module.exports = { validateRegister, validateLogin, validateSetupAdmin, validateForgotPassword, validateResetPassword, PUBLIC_REGISTRATION_ROLES };
