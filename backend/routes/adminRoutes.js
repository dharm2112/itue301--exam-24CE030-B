const express = require("express");
const {
  getOverview,
  updateAppointmentStatus,
  updateDoctorAvailability,
} = require("../controllers/adminController");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.use(authGuard, authorize("admin"));
router.get("/overview", getOverview);
router.patch("/doctors/:id/availability", updateDoctorAvailability);
router.patch("/appointments/:id/status", updateAppointmentStatus);

module.exports = router;
