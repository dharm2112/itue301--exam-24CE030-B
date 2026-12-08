const jwt = require("jsonwebtoken");

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret === "your_secret_key") {
    throw new Error("Set a private JWT_SECRET in the backend .env file.");
  }

  return secret;
};

const createAuthToken = (user) =>
  jwt.sign(
    { id: user._id.toString(), role: user.role },
    getJwtSecret(),
    { subject: user._id.toString(), expiresIn: "1h" },
  );

module.exports = { createAuthToken, getJwtSecret };
