require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Doctor = require("../models/Doctor");

const createDoctor = async () => {
  const name = process.env.DOCTOR_NAME?.trim();
  const email = process.env.DOCTOR_EMAIL?.trim().toLowerCase();
  const password = process.env.DOCTOR_PASSWORD;
  const specialty = process.env.DOCTOR_SPECIALTY?.trim();
  const consultationFee = Number(process.env.DOCTOR_CONSULTATION_FEE);

  if (!name || !email || !password || !specialty) {
    throw new Error(
      "Set DOCTOR_NAME, DOCTOR_EMAIL, DOCTOR_PASSWORD, and DOCTOR_SPECIALTY for this command.",
    );
  }

  if (
    !process.env.DOCTOR_CONSULTATION_FEE ||
    !Number.isFinite(consultationFee) ||
    consultationFee < 0
  ) {
    throw new Error(
      "Set DOCTOR_CONSULTATION_FEE to a non-negative number for this command.",
    );
  }

  if (name.length < 2 || name.length > 80) {
    throw new Error("Doctor name must be between 2 and 80 characters.");
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error(
      "Doctor password must contain 8 or more characters and be at most 72 bytes.",
    );
  }

  await connectDB();

  try {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error("An account with this email already exists.");
    }

    const user = await User.create({ name, email, password, role: "doctor" });

    try {
      await Doctor.create({ user: user._id, specialty, consultationFee });
    } catch (error) {
      await User.deleteOne({ _id: user._id });
      throw error;
    }

    console.log("Doctor account provisioned.");
  } finally {
    await mongoose.disconnect();
  }
};

createDoctor().catch((error) => {
  console.error("Doctor provisioning failed:", error.message);
  process.exitCode = 1;
});
