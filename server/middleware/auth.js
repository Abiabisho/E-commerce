// ======================== AUTH MIDDLEWARE ========================
// JWT token verification for protected routes.
// Extracts token from Authorization header (Bearer scheme).

import jwt from 'jsonwebtoken';
import logger from '../utils/logger.js';

/**
 * Protect routes — requires valid JWT access token.
 */
export function protect(req, res, next) {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized — no token provided',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    logger.warn(`Auth failed: ${error.message}`);
    return res.status(401).json({
      success: false,
      message: 'Not authorized — invalid or expired token',
    });
  }
}

/**
 * Optional auth — attaches user if token present, but doesn't block.
 */
export function optionalAuth(req, res, next) {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      // Token invalid, continue without user
    }
  }
  next();
}

export default { protect, optionalAuth };
