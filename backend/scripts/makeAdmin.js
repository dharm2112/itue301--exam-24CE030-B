require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

const makeAdmin = async () => {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    throw new Error(
      "Provide the email of an existing account: npm run make-admin -- user@example.com",
    );
  }

  await connectDB();

  try {
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("No account exists with that email.");
    }

    if (user.role !== "admin") {
      user.role = "admin";
      await user.save();
    }

    console.log("Admin access is enabled for the selected account.");
  } finally {
    await mongoose.disconnect();
  }
};

makeAdmin().catch((error) => {
  console.error("Admin account setup failed:", error.message);
  process.exitCode = 1;
});
