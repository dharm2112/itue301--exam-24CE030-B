const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");

const listDoctors = async (_req, res) => {
  const doctors = await Doctor.find({
    active: true,
    isAvailable: { $ne: false },
  })
    .populate("user", "name")
    .sort({ createdAt: 1 });

  return res.status(200).json({
    success: true,
    doctors: doctors.map((doctor) => ({
      _id: doctor._id.toString(),
      name: doctor.user.name,
      specialty: doctor.specialty,
      consultationFee: doctor.consultationFee,
      isAvailable: doctor.isAvailable !== false,
    })),
  });
};

const toggleAvailability = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid doctor id." });
  }

  const doctor = await Doctor.findOne({
    _id: req.params.id,
    user: req.user.id,
    active: true,
  });

  if (!doctor) {
    return res
      .status(404)
      .json({ success: false, message: "Doctor profile not found." });
  }

  doctor.isAvailable = doctor.isAvailable === false;
  await doctor.save();

  return res.status(200).json({
    success: true,
    doctor: {
      _id: doctor._id.toString(),
      isAvailable: doctor.isAvailable,
    },
  });
};

module.exports = { listDoctors, toggleAvailability };
