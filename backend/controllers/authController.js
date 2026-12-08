const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { createAuthToken } = require("../config/jwt");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

const register = async (req, res) => {
  const { name, email, password } = req.body ?? {};
  const normalizedName = typeof name === "string" ? name.trim() : "";
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (normalizedName.length < 2 || normalizedName.length > 80) {
    return res
      .status(400)
      .json({ message: "Name must be between 2 and 80 characters." });
  }

  if (
    normalizedEmail.length > 254 ||
    !emailPattern.test(normalizedEmail)
  ) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res
      .status(400)
      .json({
        message: "Password must contain 8 or more characters and be at most 72 bytes.",
      });
  }

  const user = new User({
    name: normalizedName,
    email: normalizedEmail,
    password,
    role: "patient",
  });

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    }

    throw error;
  }

  return res.status(201).json({
    user: toPublicUser(user),
    token: createAuthToken(user),
  });
};

const login = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res
      .status(400)
      .json({ message: "Email and password are required." });
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return res
      .status(400)
      .json({ message: "Password cannot exceed 72 UTF-8 bytes." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+password",
  );

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  return res.status(200).json({
    user: toPublicUser(user),
    token: createAuthToken(user),
  });
};

const getCurrentUser = async (req, res) => {
  const user = await User.findById(req.auth.userId);

  if (!user) {
    return res
      .status(401)
      .json({ message: "This account is no longer available." });
  }

  return res.status(200).json({ user: toPublicUser(user) });
};

module.exports = { getCurrentUser, login, register };
