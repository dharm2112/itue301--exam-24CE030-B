const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

const timeSlots = new Set([
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
]);
const visitTypes = new Set(["in-person", "video"]);

const serializeAppointment = (appointment, doctor = appointment.doctor) => ({
  _id: appointment._id.toString(),
  appointmentNo: appointment.appointmentNo,
  doctorId: doctor._id.toString(),
  doctorName: doctor.user.name,
  date: appointment.date,
  timeSlot: appointment.timeSlot,
  visitType: appointment.visitType,
  status: appointment.status,
  fee: appointment.fee,
});

const getMyAppointments = async (req, res) => {
  const appointments = await Appointment.find({ patient: req.auth.userId })
    .populate({
      path: "doctor",
      select: "user specialty consultationFee",
      populate: { path: "user", select: "name" },
    })
    .sort({ date: 1, timeSlot: 1 });

  return res.status(200).json({
    appointments: appointments.map((appointment) =>
      serializeAppointment(appointment),
    ),
  });
};

const bookAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body ?? {};

  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ message: "Select a valid doctor." });
  }

  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(`${date}T00:00:00.000Z`)) ||
    new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date
  ) {
    return res.status(400).json({ message: "Select a valid appointment date." });
  }

  if (date < new Date().toISOString().slice(0, 10)) {
    return res
      .status(400)
      .json({ message: "Appointment date cannot be in the past." });
  }

  if (!timeSlots.has(timeSlot)) {
    return res.status(400).json({ message: "Select a valid time slot." });
  }

  if (!visitTypes.has(visitType)) {
    return res.status(400).json({ message: "Select a valid visit type." });
  }

  const doctor = await Doctor.findOne({ _id: doctorId, active: true }).populate(
    "user",
    "name",
  );

  if (!doctor) {
    return res.status(404).json({ message: "The selected doctor is unavailable." });
  }

  const existingAppointment = await Appointment.exists({
    doctor: doctor._id,
    date,
    timeSlot,
    slotReserved: true,
  });

  if (existingAppointment) {
    return res.status(409).json({ message: "That appointment slot is already taken." });
  }

  const fee = Math.round(
    doctor.consultationFee * (visitType === "video" ? 0.8 : 1),
  );

  try {
    const appointment = await Appointment.create({
      appointmentNo: `MS-${randomUUID().replace(/-/g, "").toUpperCase()}`,
      patient: req.auth.userId,
      doctor: doctor._id,
      date,
      timeSlot,
      visitType,
      fee,
    });

    return res.status(201).json({
      appointment: serializeAppointment(appointment, doctor),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That appointment slot is already taken." });
    }

    throw error;
  }
};

const cancelAppointment = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid appointment id." });
  }

  const appointment = await Appointment.findOne({
    _id: req.params.id,
    patient: req.auth.userId,
  }).populate({
    path: "doctor",
    select: "user specialty consultationFee",
    populate: { path: "user", select: "name" },
  });

  if (!appointment) {
    return res.status(404).json({ message: "Appointment not found." });
  }

  if (appointment.status !== "booked") {
    return res
      .status(409)
      .json({ message: "Only booked appointments can be cancelled." });
  }

  appointment.status = "cancelled";
  appointment.slotReserved = false;
  await appointment.save();

  return res.status(200).json({
    appointment: serializeAppointment(appointment),
  });
};

module.exports = {
  bookAppointment,
  cancelAppointment,
  getMyAppointments,
  serializeAppointment,
};
