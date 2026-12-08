const mongoose = require("mongoose");
const {
  APPOINTMENT_STATUSES,
} = require("../config/appointmentOptions");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const User = require("../models/User");

const getOverview = async (_req, res) => {
  const [doctors, patients, appointments] = await Promise.all([
    Doctor.find()
      .populate("user", "name email")
      .sort({ createdAt: 1 }),
    User.find({ role: "patient" })
      .select("name email phone createdAt")
      .sort({ createdAt: -1 }),
    Appointment.find()
      .populate("patient", "name email phone")
      .populate({
        path: "doctor",
        select: "user specialty consultationFee isAvailable active",
        populate: { path: "user", select: "name email" },
      })
      .sort({ date: -1, timeSlot: 1 }),
  ]);

  const appointmentRows = appointments.map((appointment) => ({
    _id: appointment._id.toString(),
    appointmentNo: appointment.appointmentNo,
    patientName: appointment.patient?.name || "Patient profile unavailable",
    patientEmail: appointment.patient?.email || "",
    doctorId: appointment.doctor?._id.toString() || "",
    doctorName: appointment.doctor?.user?.name || "Doctor profile unavailable",
    doctorSpecialty: appointment.doctor?.specialty || "",
    date: appointment.date,
    timeSlot: appointment.timeSlot,
    visitType: appointment.visitType,
    status: appointment.status,
    fee: appointment.fee,
  }));

  return res.status(200).json({
    success: true,
    stats: {
      doctors: doctors.length,
      availableDoctors: doctors.filter(
        (doctor) => doctor.active && doctor.isAvailable,
      ).length,
      patients: patients.length,
      appointments: appointments.length,
      bookedAppointments: appointments.filter(
        (appointment) => appointment.status === "booked",
      ).length,
      completedAppointments: appointments.filter(
        (appointment) => appointment.status === "completed",
      ).length,
    },
    doctors: doctors.map((doctor) => ({
      _id: doctor._id.toString(),
      name: doctor.user?.name || "Doctor account unavailable",
      email: doctor.user?.email || "",
      specialty: doctor.specialty,
      consultationFee: doctor.consultationFee,
      isAvailable: doctor.isAvailable,
      active: doctor.active,
    })),
    patients: patients.map((patient) => ({
      _id: patient._id.toString(),
      name: patient.name,
      email: patient.email,
      phone: patient.phone || "",
    })),
    appointments: appointmentRows,
  });
};

const updateDoctorAvailability = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid doctor id." });
  }

  if (typeof req.body?.isAvailable !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Availability must be true or false.",
    });
  }

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    return res
      .status(404)
      .json({ success: false, message: "Doctor profile not found." });
  }

  doctor.isAvailable = req.body.isAvailable;
  await doctor.save();

  return res.status(200).json({
    success: true,
    doctor: {
      _id: doctor._id.toString(),
      isAvailable: doctor.isAvailable,
    },
  });
};

const updateAppointmentStatus = async (req, res) => {
  const { status } = req.body ?? {};

  if (!APPOINTMENT_STATUSES.includes(status)) {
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

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res
      .status(404)
      .json({ success: false, message: "Appointment not found." });
  }

  const slotReserved = status !== "cancelled";
  if (slotReserved && !appointment.slotReserved) {
    const conflictingAppointment = await Appointment.exists({
      _id: { $ne: appointment._id },
      doctor: appointment.doctor,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      slotReserved: true,
    });

    if (conflictingAppointment) {
      return res.status(409).json({
        success: false,
        message: "That appointment slot is already taken.",
      });
    }
  }

  appointment.status = status;
  appointment.slotReserved = slotReserved;
  await appointment.save();

  return res.status(200).json({
    success: true,
    appointment: {
      _id: appointment._id.toString(),
      status: appointment.status,
      slotReserved: appointment.slotReserved,
    },
  });
};

module.exports = {
  getOverview,
  updateAppointmentStatus,
  updateDoctorAvailability,
};
