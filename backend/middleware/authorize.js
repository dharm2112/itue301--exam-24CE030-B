const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res
      .status(401)
      .json({ success: false, message: "Sign in to continue." });
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "You do not have access to this resource.",
    });
  }

  return next();
};

module.exports = authorize;
