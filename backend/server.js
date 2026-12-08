require("dotenv").config();

const cors = require("cors");
const express = require("express");
const connectDB = require("./config/db");
const { getJwtSecret } = require("./config/jwt");
const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const doctorRoutes = require("./routes/doctorRoutes");

const app = express();
const port = process.env.PORT || 5000;
const allowedOrigins = (
  process.env.FRONTEND_ORIGIN ||
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("This frontend origin is not allowed by CORS."));
    },
  }),
);
app.use(express.json({ limit: "10kb" }));

app.get("/", (_req, res) => {
  res.status(200).json({ message: "MediSlot API is running" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

app.use((error, _req, res, _next) => {
  console.error("Request failed:", error.message);
  res.status(500).json({ message: "An unexpected server error occurred." });
});

const startServer = async () => {
  getJwtSecret();
  await connectDB();

  return app.listen(port, () => {
    console.log(`MediSlot API listening on port ${port}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error("MediSlot API could not start:", error.message);
    process.exit(1);
  });
}

module.exports = { app, startServer };
