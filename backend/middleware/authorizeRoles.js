const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.auth || !allowedRoles.includes(req.auth.role)) {
    return res.status(403).json({ message: "You do not have access to this resource." });
  }

  return next();
};

module.exports = authorizeRoles;
