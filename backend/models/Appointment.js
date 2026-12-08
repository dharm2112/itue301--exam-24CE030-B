const mongoose = require("mongoose");
const {
  APPOINTMENT_STATUSES,
  TIME_SLOTS,
  VISIT_TYPES,
} = require("../config/appointmentOptions");

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: true,
      unique: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    timeSlot: {
      type: String,
      required: true,
      enum: TIME_SLOTS,
    },
    visitType: {
      type: String,
      required: true,
      enum: VISIT_TYPES,
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: "booked",
      required: true,
    },
    fee: {
      type: Number,
      required: true,
      min: 0,
    },
    slotReserved: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { timestamps: true },
);

appointmentSchema.index(
  { doctor: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { slotReserved: true },
  },
);

module.exports = mongoose.model("Appointment", appointmentSchema);
