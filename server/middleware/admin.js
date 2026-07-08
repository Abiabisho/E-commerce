// ======================== ROLE-BASED ACCESS MIDDLEWARE ========================
// Checks user role for admin/seller-only routes.

/**
 * Restricts access to specified roles.
 * @param  {...string} roles - 'admin', 'seller', 'user'
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this route`,
      });
    }

    next();
  };
}

/**
 * Admin-only shortcut.
 */
export function adminOnly(req, res, next) {
  return authorize('admin')(req, res, next);
}

/**
 * Seller or Admin access.
 */
export function sellerOrAdmin(req, res, next) {
  return authorize('seller', 'admin')(req, res, next);
}

export default { authorize, adminOnly, sellerOrAdmin };
