const express = require("express");
const {
  bookAppointment,
  cancelAppointment,
  getMyAppointments,
} = require("../controllers/appointmentController");
const authenticate = require("../middleware/authenticate");
const authorizeRoles = require("../middleware/authorizeRoles");

const router = express.Router();

router.get("/my", authenticate, authorizeRoles("patient"), getMyAppointments);
router.post("/", authenticate, authorizeRoles("patient"), bookAppointment);
router.patch(
  "/:id/cancel",
  authenticate,
  authorizeRoles("patient"),
  cancelAppointment,
);

module.exports = router;
