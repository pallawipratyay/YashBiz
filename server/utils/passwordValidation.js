const PASSWORD_REQUIREMENTS = 'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.';

const isStrongPassword = (password) => (
  typeof password === 'string'
  && password.length >= 8
  && /[a-z]/.test(password)
  && /[A-Z]/.test(password)
  && /\d/.test(password)
  && /[^A-Za-z0-9]/.test(password)
);

module.exports = { isStrongPassword, PASSWORD_REQUIREMENTS };
