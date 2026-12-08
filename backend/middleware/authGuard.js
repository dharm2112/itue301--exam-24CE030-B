const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("../config/jwt");

const unauthorized = (res, message) =>
  res.status(401).json({ success: false, message });

const authGuard = (req, res, next) => {
  const authorization = req.get("authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return unauthorized(res, "Sign in to continue.");
  }

  const token = authorization.slice("Bearer ".length).trim();

  if (!token) {
    return unauthorized(res, "Sign in to continue.");
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const id =
      typeof payload === "object" ? payload.id || payload.sub : undefined;

    if (
      typeof payload !== "object" ||
      typeof id !== "string" ||
      (payload.id && payload.sub && payload.id !== payload.sub) ||
      !["patient", "doctor", "admin"].includes(payload.role)
    ) {
      return unauthorized(res, "The sign-in token is invalid.");
    }

    req.user = { id, role: payload.role };
    req.auth = { userId: id, role: payload.role };
    return next();
  } catch (error) {
    if (
      ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(
        error.name,
      )
    ) {
      return unauthorized(res, "The sign-in token is invalid or expired.");
    }

    return next(error);
  }
};

module.exports = authGuard;
