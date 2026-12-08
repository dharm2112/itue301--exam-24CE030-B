const mongoose = require("mongoose");

const timeSlots = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
];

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
      enum: timeSlots,
    },
    visitType: {
      type: String,
      required: true,
      enum: ["in-person", "video"],
    },
    status: {
      type: String,
      enum: [
        "booked",
        "checked-in",
        "in-consultation",
        "completed",
        "cancelled",
      ],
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
