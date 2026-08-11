// ============================================================
//  YashBiz Marketing - JWT Token Helper
//  Provides a utility to sign a JSON Web Token (JWT) for a user.
//  The token is signed with the JWT_SECRET and expires based on
//  the JWT_EXPIRES_IN environment variable.
// ============================================================

const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Generate a signed JWT access token for the given user.
 * Each token carries a unique tokenId (for session tracking) so
 * the server can revoke individual sessions / all sessions.
 *
 * @param {Object} user - The user document (id + role).
 * @returns {{ token: string, tokenId: string }} The signed JWT and its ID.
 */
const generateToken = (user) => {
  const tokenId = crypto.randomBytes(24).toString('hex');
  const token = jwt.sign(
    {
      id: user._id,
      userId: user._id,
      role: user.role,
      tokenId,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
  return { token, tokenId };
};

module.exports = generateToken;
