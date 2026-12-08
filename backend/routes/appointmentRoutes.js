const express = require("express");
const {
  bookAppointment,
  cancelAppointment,
  getDoctorAppointments,
  getMyAppointments,
  updateAppointmentStatus,
} = require("../controllers/appointmentController");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateAppointment = require("../middleware/validateAppointment");

const router = express.Router();

router.get("/doctor", authGuard, authorize("doctor"), getDoctorAppointments);
router.get("/my", authGuard, authorize("patient"), getMyAppointments);
router.post(
  "/",
  authGuard,
  authorize("patient"),
  validateAppointment,
  bookAppointment,
);
router.patch(
  "/:id/cancel",
  authGuard,
  authorize("patient"),
  cancelAppointment,
);
router.patch(
  "/:id/status",
  authGuard,
  authorize("doctor"),
  updateAppointmentStatus,
);

module.exports = router;
