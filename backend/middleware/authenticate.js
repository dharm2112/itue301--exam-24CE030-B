const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("../config/jwt");

const authenticate = (req, res, next) => {
  const authorization = req.get("authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Sign in to continue." });
  }

  const token = authorization.slice("Bearer ".length).trim();

  if (!token) {
    return res.status(401).json({ message: "Sign in to continue." });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      !["patient", "doctor"].includes(payload.role)
    ) {
      return res.status(401).json({ message: "The sign-in token is invalid." });
    }

    req.auth = { userId: payload.sub, role: payload.role };
    return next();
  } catch (error) {
    if (
      ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(
        error.name,
      )
    ) {
      return res
        .status(401)
        .json({ message: "The sign-in token is invalid or expired." });
    }

    return next(error);
  }
};

module.exports = authenticate;
