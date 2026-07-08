// ======================== VALIDATION MIDDLEWARE ========================
// Wrapper for express-validator to standardize validation error responses.

import { validationResult } from 'express-validator';

/**
 * Runs validation checks and returns errors if any exist.
 * Use after express-validator check/body chains in route definitions.
 */
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
}

export default validate;
