const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const {
  APPOINTMENT_STATUSES,
} = require("../config/appointmentOptions");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

const nextStatus = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed",
};

const serializeAppointment = (appointment, doctor = appointment.doctor) => ({
  _id: appointment._id.toString(),
  appointmentNo: appointment.appointmentNo,
  doctorId: doctor._id.toString(),
  doctorName: doctor.user.name,
  doctorSpecialty: doctor.specialty,
  date: appointment.date,
  timeSlot: appointment.timeSlot,
  visitType: appointment.visitType,
  status: appointment.status,
  fee: appointment.fee,
});

const getMyAppointments = async (req, res) => {
  const appointments = await Appointment.find({ patient: req.user.id })
    .populate({
      path: "doctor",
      select: "user specialty consultationFee",
      populate: { path: "user", select: "name" },
    })
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    appointments: appointments.map((appointment) =>
      serializeAppointment(appointment),
    ),
  });
};

const getDoctorAppointments = async (req, res) => {
  const doctor = await Doctor.findOne({
    user: req.user.id,
    active: true,
  }).populate("user", "name");

  if (!doctor) {
    return res
      .status(404)
      .json({ success: false, message: "Doctor profile not found." });
  }

  const appointments = await Appointment.find({ doctor: doctor._id })
    .populate("patient", "name email phone")
    .sort({ date: 1, timeSlot: 1 });

  return res.status(200).json({
    success: true,
    appointments: appointments.map((appointment) => ({
      ...serializeAppointment(appointment, doctor),
      patientName: appointment.patient?.name || "Patient profile unavailable",
      patientEmail: appointment.patient?.email || "",
      patientPhone: appointment.patient?.phone || "",
    })),
  });
};

const bookAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.appointmentInput;
  const doctor = await Doctor.findOne({
    _id: doctorId,
    active: true,
    isAvailable: { $ne: false },
  }).populate("user", "name");

  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: "The selected doctor is unavailable.",
    });
  }

  const existingAppointment = await Appointment.exists({
    doctor: doctor._id,
    date,
    timeSlot,
    slotReserved: true,
  });

  if (existingAppointment) {
    return res.status(409).json({
      success: false,
      message: "That appointment slot is already taken.",
    });
  }

  const fee = Math.round(
    doctor.consultationFee * (visitType === "video" ? 0.8 : 1),
  );

  try {
    const appointment = await Appointment.create({
      appointmentNo: `MS-${randomUUID().replace(/-/g, "").toUpperCase()}`,
      patient: req.user.id,
      doctor: doctor._id,
      date,
      timeSlot,
      visitType,
      fee,
    });

    return res.status(201).json({
      success: true,
      appointment: serializeAppointment(appointment, doctor),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "That appointment slot is already taken.",
      });
    }

    throw error;
  }
};

const cancelAppointment = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid appointment id." });
  }

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res
      .status(404)
      .json({ success: false, message: "Appointment not found." });
  }

  if (appointment.patient.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: "You can only cancel your own appointments.",
    });
  }

  if (appointment.status !== "booked") {
    return res.status(409).json({
      success: false,
      message: "Only booked appointments can be cancelled.",
    });
  }

  appointment.status = "cancelled";
  appointment.slotReserved = false;
  await appointment.save();
  await appointment.populate({
    path: "doctor",
    select: "user specialty consultationFee",
    populate: { path: "user", select: "name" },
  });

  return res.status(200).json({
    success: true,
    appointment: serializeAppointment(appointment),
  });
};

const updateAppointmentStatus = async (req, res) => {
  const { status } = req.body ?? {};

  if (!APPOINTMENT_STATUSES.includes(status) || status === "cancelled") {
    return res.status(400).json({
      success: false,
      message: "Select a valid appointment status.",
    });
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid appointment id." });
  }

  const doctor = await Doctor.findOne({
    user: req.user.id,
    active: true,
  }).populate("user", "name");

  if (!doctor) {
    return res
      .status(404)
      .json({ success: false, message: "Doctor profile not found." });
  }

  const appointment = await Appointment.findOne({
    _id: req.params.id,
    doctor: doctor._id,
  });

  if (!appointment) {
    return res
      .status(404)
      .json({ success: false, message: "Appointment not found." });
  }

  if (nextStatus[appointment.status] !== status) {
    return res.status(409).json({
      success: false,
      message: "That appointment status transition is not allowed.",
    });
  }

  appointment.status = status;
  await appointment.save();

  return res.status(200).json({
    success: true,
    appointment: serializeAppointment(appointment, doctor),
  });
};

module.exports = {
  bookAppointment,
  cancelAppointment,
  getDoctorAppointments,
  getMyAppointments,
  serializeAppointment,
  updateAppointmentStatus,
};
