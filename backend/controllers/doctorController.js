const Doctor = require("../models/Doctor");

const listDoctors = async (_req, res) => {
  const doctors = await Doctor.find({ active: true })
    .populate("user", "name")
    .sort({ createdAt: 1 });

  return res.status(200).json({
    doctors: doctors.map((doctor) => ({
      _id: doctor._id.toString(),
      name: doctor.user.name,
      specialty: doctor.specialty,
      consultationFee: doctor.consultationFee,
    })),
  });
};

module.exports = { listDoctors };
