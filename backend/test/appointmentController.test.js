const assert = require("node:assert/strict");
const { test } = require("node:test");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const {
  bookAppointment,
  cancelAppointment,
  getMyAppointments,
} = require("../controllers/appointmentController");

const createResponse = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);

const makeDoctor = () => ({
  _id: new mongoose.Types.ObjectId(),
  user: { name: "Dr. Test" },
  specialty: "Cardiology",
  consultationFee: 501,
});

test("lists the signed-in patient's appointments", async (t) => {
  const doctor = makeDoctor();
  const appointment = {
    _id: new mongoose.Types.ObjectId(),
    appointmentNo: "MS-TEST001",
    doctor,
    date: futureDate,
    timeSlot: "09:30",
    visitType: "video",
    status: "booked",
    fee: 401,
  };
  const query = {
    populate() {
      return this;
    },
    sort() {
      return Promise.resolve([appointment]);
    },
  };

  t.mock.method(Appointment, "find", (filter) => {
    assert.equal(filter.patient, "patient-id");
    return query;
  });

  const res = createResponse();
  await getMyAppointments({ auth: { userId: "patient-id" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.appointments[0].appointmentNo, "MS-TEST001");
  assert.equal(res.body.appointments[0].doctorName, "Dr. Test");
});

test("calculates video consultation fees on the server when booking", async (t) => {
  const doctor = makeDoctor();
  let createdAppointment;

  t.mock.method(Doctor, "findOne", () => ({
    populate: async () => doctor,
  }));
  t.mock.method(Appointment, "exists", async () => null);
  t.mock.method(Appointment, "create", async (appointment) => {
    createdAppointment = appointment;
    return { ...appointment, _id: new mongoose.Types.ObjectId() };
  });

  const res = createResponse();
  await bookAppointment(
    {
      auth: { userId: "patient-id" },
      body: {
        doctorId: doctor._id.toString(),
        date: futureDate,
        timeSlot: "09:30",
        visitType: "video",
      },
    },
    res,
  );

  assert.equal(res.statusCode, 201);
  assert.equal(createdAppointment.fee, 401);
  assert.equal(res.body.appointment.fee, 401);
  assert.match(res.body.appointment.appointmentNo, /^MS-[A-F0-9]{32}$/);
});

test("rejects an already-reserved appointment slot", async (t) => {
  const doctor = makeDoctor();
  t.mock.method(Doctor, "findOne", () => ({
    populate: async () => doctor,
  }));
  t.mock.method(Appointment, "exists", async () => ({ _id: "existing" }));
  t.mock.method(Appointment, "create", () => {
    assert.fail("A conflicting slot must not be created.");
  });

  const res = createResponse();
  await bookAppointment(
    {
      auth: { userId: "patient-id" },
      body: {
        doctorId: doctor._id.toString(),
        date: futureDate,
        timeSlot: "09:30",
        visitType: "in-person",
      },
    },
    res,
  );

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.message, "That appointment slot is already taken.");
});

test("cancels the owned appointment and releases its slot", async (t) => {
  const doctor = makeDoctor();
  const appointment = {
    _id: new mongoose.Types.ObjectId(),
    appointmentNo: "MS-TEST002",
    doctor,
    date: futureDate,
    timeSlot: "10:00",
    visitType: "in-person",
    status: "booked",
    fee: 501,
    slotReserved: true,
    async save() {},
  };
  const query = {
    populate: async (options) => {
      assert.equal(options.path, "doctor");
      return appointment;
    },
  };

  t.mock.method(Appointment, "findOne", (filter) => {
    assert.equal(filter._id, appointment._id.toString());
    assert.equal(filter.patient, "patient-id");
    return query;
  });

  const res = createResponse();
  await cancelAppointment(
    {
      auth: { userId: "patient-id" },
      params: { id: appointment._id.toString() },
    },
    res,
  );

  assert.equal(res.statusCode, 200);
  assert.equal(appointment.status, "cancelled");
  assert.equal(appointment.slotReserved, false);
  assert.equal(res.body.appointment._id, appointment._id.toString());
});
