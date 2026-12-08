const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { createAuthToken } = require("../config/jwt");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9][0-9()\-\s]{6,19}$/;

const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

const register = async (req, res) => {
  const { name, email, password, phone } = req.body ?? {};
  const normalizedName = typeof name === "string" ? name.trim() : "";
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  const normalizedPhone = typeof phone === "string" ? phone.trim() : "";

  if (normalizedName.length < 2 || normalizedName.length > 80) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Name must be between 2 and 80 characters.",
      });
  }

  if (
    normalizedEmail.length > 254 ||
    !emailPattern.test(normalizedEmail)
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Enter a valid email address." });
  }

  if (
    normalizedPhone.length < 7 ||
    normalizedPhone.length > 20 ||
    !phonePattern.test(normalizedPhone)
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid phone number.",
    });
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Password must contain 8 or more characters and be at most 72 bytes.",
      });
  }

  const user = new User({
    name: normalizedName,
    email: normalizedEmail,
    phone: normalizedPhone,
    password,
    role: "patient",
  });

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({
          success: false,
          message: "An account with this email already exists.",
        });
    }

    throw error;
  }

  return res.status(201).json({
    success: true,
    user: toPublicUser(user),
    token: createAuthToken(user),
  });
};

const login = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res
      .status(400)
      .json({
        success: false,
        message: "Email and password are required.",
      });
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Password cannot exceed 72 UTF-8 bytes.",
      });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+password",
  );

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid email or password." });
  }

  return res.status(200).json({
    success: true,
    user: toPublicUser(user),
    token: createAuthToken(user),
  });
};

const getCurrentUser = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res
      .status(401)
      .json({
        success: false,
        message: "This account is no longer available.",
      });
  }

  return res.status(200).json({ success: true, user: toPublicUser(user) });
};

module.exports = { getCurrentUser, login, register };
