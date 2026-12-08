require("dotenv").config();

const cors = require("cors");
const express = require("express");
const connectDB = require("./config/db");
const { getJwtSecret } = require("./config/jwt");
const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const adminRoutes = require("./routes/adminRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const requestLogger = require("./middleware/requestLogger");

const app = express();
const port = process.env.PORT || 5000;
const allowedOrigins = (
  process.env.FRONTEND_ORIGIN ||
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(requestLogger);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const error = new Error("This frontend origin is not allowed by CORS.");
      error.status = 403;
      return callback(error);
    },
  }),
);
app.use(express.json({ limit: "10kb" }));

app.get("/", (_req, res) => {
  res.status(200).json({ success: true, message: "MediSlot API is running" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

app.use((error, _req, res, _next) => {
  console.error("Request failed:", error.message);

  if (res.headersSent) {
    return res.end();
  }

  let status = 500;
  let message = "An unexpected server error occurred.";

  if (error.code === 11000) {
    status = 409;
    message = "A resource with that value already exists.";
  } else if (
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error.type === "entity.parse.failed" ||
    error.status === 400 ||
    error.status === 413
  ) {
    status = 400;
    message = "The request data is invalid.";
  } else if (error.status === 403) {
    status = 403;
    message = "This request is not allowed.";
  }

  return res.status(status).json({ success: false, message });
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
