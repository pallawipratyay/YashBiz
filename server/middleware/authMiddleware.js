// ============================================================
//  YashBiz Marketing - Authentication Middleware
//  Provides:
//    - protect: Verifies a valid JWT in the Authorization header
//      and attaches the authenticated user to req.user.
//    - authorize(...roles): Restricts access to specific roles.
// ============================================================

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');
const { createError } = require('../utils/errorHelper');

// ------------------------------------------------------------
// Middleware: protect (verify JWT and load user)
// ------------------------------------------------------------
const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Extract the token from the Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    // 2. If no token was provided, reject
    if (!token) {
      return next(createError(401, 'Not authorized, no token provided'));
    }

    // 3. Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Load the user from the database (exclude password)
    const user = await User.findById(decoded.userId || decoded.id).select('-password');

    if (!user) {
      return next(createError(401, 'Not authorized, user not found'));
    }

    // 5. Reject if the user account is inactive
    if (!user.isActive) {
      return next(createError(403, 'Account is deactivated'));
    }

    if (user.changedPasswordAfter(decoded.iat)) {
      return next(createError(401, 'Password was changed. Please log in again.'));
    }

    // 5b. Validate the session (active + not expired) so users can be
    //     logged out from all devices.
    if (decoded.tokenId) {
      const session = await Session.findOne({ tokenId: decoded.tokenId, user: user._id });
      if (!session || !session.isActive) {
        return next(createError(401, 'Session has been terminated. Please log in again.'));
      }
      if (session.expiresAt && session.expiresAt < new Date()) {
        session.isActive = false;
        await session.save();
        return next(createError(401, 'Session has expired. Please log in again.'));
      }
      // Touch lastActiveAt periodically (avoid writing on every request).
      if (!session.lastActiveAt || Date.now() - new Date(session.lastActiveAt).getTime() > 5 * 60 * 1000) {
        session.lastActiveAt = new Date();
        await session.save();
      }
    }

    // 6. Attach only verified authentication data to the request.  Handlers
    // use this (rather than a client-supplied token value) to revoke the
    // precise session during logout.
    req.user = user;
    req.auth = decoded;
    next();
  } catch (error) {
    // Handle JWT-specific errors via the error middleware
    next(error);
  }
};

// ------------------------------------------------------------
// Middleware: authorize(...roles)
// Usage: router.get('/admin', protect, authorize('admin'), handler)
// ------------------------------------------------------------
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(createError(401, 'Not authorized'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        createError(
          403,
          `Access denied: role '${req.user.role}' is not allowed to access this resource`
        )
      );
    }

    next();
  };
};

const allowRoles = authorize;

module.exports = { protect, authorize, allowRoles };
