const mongoose = require("mongoose");
const { TIME_SLOTS, VISIT_TYPES } = require("../config/appointmentOptions");

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body ?? {};

  if (!mongoose.isValidObjectId(doctorId)) {
    return res
      .status(400)
      .json({ success: false, message: "Select a valid doctor." });
  }

  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(`${date}T00:00:00.000Z`)) ||
    new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Select a valid appointment date." });
  }

  if (date < new Date().toISOString().slice(0, 10)) {
    return res.status(400).json({
      success: false,
      message: "Appointment date cannot be in the past.",
    });
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    return res
      .status(400)
      .json({ success: false, message: "Select a valid time slot." });
  }

  if (!VISIT_TYPES.includes(visitType)) {
    return res
      .status(400)
      .json({ success: false, message: "Select a valid visit type." });
  }

  req.appointmentInput = { doctorId, date, timeSlot, visitType };
  return next();
};

module.exports = validateAppointment;
