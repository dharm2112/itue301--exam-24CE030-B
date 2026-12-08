require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Appointment = require("./models/Appointment");
const Doctor = require("./models/Doctor");
const User = require("./models/User");

const demoPassword = "MediSlotDemo123!";

const patientData = [
  { name: "Aarav Patel", email: "aarav@example.com" },
  { name: "Diya Shah", email: "diya@example.com" },
  { name: "Krish Mehta", email: "krish@example.com" },
];

const doctorData = [
  {
    name: "Dr. Rahul Patel",
    email: "dr.rahul.patel@medislot.example",
    specialty: "Cardiologist",
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: "Dr. Priya Shah",
    email: "dr.priya.shah@medislot.example",
    specialty: "Dermatologist",
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: "Dr. Amit Mehta",
    email: "dr.amit.mehta@medislot.example",
    specialty: "Neurologist",
    consultationFee: 1000,
    isAvailable: true,
  },
  {
    name: "Dr. Neha Desai",
    email: "dr.neha.desai@medislot.example",
    specialty: "Pediatrician",
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: "Dr. Karan Joshi",
    email: "dr.karan.joshi@medislot.example",
    specialty: "Orthopedic",
    consultationFee: 700,
    isAvailable: false,
  },
];

const appointmentData = [
  {
    appointmentNo: "MS-DUMMY-SEED-001",
    patientIndex: 0,
    doctorIndex: 0,
    daysFromToday: 2,
    timeSlot: "09:00",
    visitType: "in-person",
    status: "booked",
  },
  {
    appointmentNo: "MS-DUMMY-SEED-002",
    patientIndex: 1,
    doctorIndex: 1,
    daysFromToday: 0,
    timeSlot: "10:00",
    visitType: "video",
    status: "checked-in",
  },
  {
    appointmentNo: "MS-DUMMY-SEED-003",
    patientIndex: 2,
    doctorIndex: 2,
    daysFromToday: 0,
    timeSlot: "09:30",
    visitType: "in-person",
    status: "in-consultation",
  },
  {
    appointmentNo: "MS-DUMMY-SEED-004",
    patientIndex: 0,
    doctorIndex: 3,
    daysFromToday: -1,
    timeSlot: "09:00",
    visitType: "video",
    status: "completed",
  },
  {
    appointmentNo: "MS-DUMMY-SEED-005",
    patientIndex: 1,
    doctorIndex: 4,
    daysFromToday: -1,
    timeSlot: "09:30",
    visitType: "in-person",
    status: "cancelled",
  },
  {
    appointmentNo: "MS-DUMMY-SEED-006",
    patientIndex: 2,
    doctorIndex: 0,
    daysFromToday: 3,
    timeSlot: "10:30",
    visitType: "video",
    status: "booked",
  },
];

const dateFromToday = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const findOrCreateUser = async (data, role) => {
  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    return { user: existingUser, created: false };
  }

  const user = await User.create({
    name: data.name,
    email: data.email,
    password: demoPassword,
    role,
  });
  return { user, created: true };
};

const seed = async () => {
  let patientsAdded = 0;
  let doctorsAdded = 0;
  let appointmentsAdded = 0;

  try {
    await connectDB();

    const patients = [];
    for (const data of patientData) {
      const result = await findOrCreateUser(data, "patient");
      patients.push(result.user);
      if (result.created) patientsAdded += 1;
    }

    const doctors = [];
    for (const data of doctorData) {
      const { user } = await findOrCreateUser(data, "doctor");

      let doctor = await Doctor.findOne({ user: user._id });
      if (!doctor) {
        doctor = await Doctor.create({
          user: user._id,
          specialty: data.specialty,
          consultationFee: data.consultationFee,
          isAvailable: data.isAvailable,
        });
        doctorsAdded += 1;
      }
      doctors.push(doctor);
    }

    for (const data of appointmentData) {
      const existingAppointment = await Appointment.findOne({
        appointmentNo: data.appointmentNo,
      });
      if (existingAppointment) {
        continue;
      }

      let dateOffset = data.daysFromToday;
      let date = dateFromToday(dateOffset);
      let attempts = 0;
      while (
        data.status !== "cancelled" &&
        (await Appointment.exists({
          doctor: doctors[data.doctorIndex]._id,
          date,
          timeSlot: data.timeSlot,
          slotReserved: true,
        }))
      ) {
        if (attempts >= 365) {
          throw new Error(
            `Could not find an available slot for ${data.appointmentNo}.`,
          );
        }
        dateOffset += data.daysFromToday < 0 ? -1 : 1;
        date = dateFromToday(dateOffset);
        attempts += 1;
      }

      const doctor = doctors[data.doctorIndex];
      await Appointment.create({
        appointmentNo: data.appointmentNo,
        patient: patients[data.patientIndex]._id,
        doctor: doctor._id,
        date,
        timeSlot: data.timeSlot,
        visitType: data.visitType,
        status: data.status,
        fee: Math.round(
          doctor.consultationFee * (data.visitType === "video" ? 0.8 : 1),
        ),
        slotReserved: data.status !== "cancelled",
      });
      appointmentsAdded += 1;
    }

    console.log(
      `Seed complete: ${doctorsAdded} doctors, ${patientsAdded} patients, ${appointmentsAdded} appointments added.`,
    );
  } finally {
    await mongoose.disconnect();
  }
};

seed().catch((error) => {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
});
