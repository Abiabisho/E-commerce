// ======================== RATE LIMITER ========================
// Rate limiting for API endpoints to prevent abuse.

import rateLimit from 'express-rate-limit';

// General API rate limit: 1000 requests per 15 minutes (generous for development)
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Auth-specific rate limit: 50 attempts per 15 minutes
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again in 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Payment rate limit: 20 attempts per 15 minutes
export const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many payment attempts. Please try again later.',
  },
});

export default { generalLimiter, authLimiter, paymentLimiter };
