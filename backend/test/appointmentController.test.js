const assert = require("node:assert/strict");
const { test } = require("node:test");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const {
  bookAppointment,
  cancelAppointment,
  getMyAppointments,
  updateAppointmentStatus,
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

test("lists the signed-in patient's appointments newest first", async (t) => {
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
    sort(sortOrder) {
      assert.deepEqual(sortOrder, { createdAt: -1 });
      return Promise.resolve([appointment]);
    },
  };

  t.mock.method(Appointment, "find", (filter) => {
    assert.equal(filter.patient, "patient-id");
    return query;
  });

  const res = createResponse();
  await getMyAppointments({ user: { id: "patient-id" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.appointments[0].appointmentNo, "MS-TEST001");
  assert.equal(res.body.appointments[0].doctorName, "Dr. Test");
  assert.equal(res.body.success, true);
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
      user: { id: "patient-id" },
      appointmentInput: {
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
      user: { id: "patient-id" },
      appointmentInput: {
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
  const patientId = new mongoose.Types.ObjectId();
  const appointment = {
    _id: new mongoose.Types.ObjectId(),
    patient: patientId,
    appointmentNo: "MS-TEST002",
    doctor,
    date: futureDate,
    timeSlot: "10:00",
    visitType: "in-person",
    status: "booked",
    fee: 501,
    slotReserved: true,
    async save() {},
    async populate(options) {
      assert.equal(options.path, "doctor");
      return this;
    },
  };

  t.mock.method(Appointment, "findById", (id) => {
    assert.equal(id, appointment._id.toString());
    return Promise.resolve(appointment);
  });

  const res = createResponse();
  await cancelAppointment(
    {
      user: { id: patientId.toString() },
      params: { id: appointment._id.toString() },
    },
    res,
  );

  assert.equal(res.statusCode, 200);
  assert.equal(appointment.status, "cancelled");
  assert.equal(appointment.slotReserved, false);
  assert.equal(res.body.appointment._id, appointment._id.toString());
});

test("moves a doctor's appointment only to the next status", async (t) => {
  const doctor = makeDoctor();
  const appointment = {
    _id: new mongoose.Types.ObjectId(),
    appointmentNo: "MS-TEST003",
    doctor,
    date: futureDate,
    timeSlot: "10:30",
    visitType: "in-person",
    status: "booked",
    fee: 501,
    async save() {},
  };

  t.mock.method(Doctor, "findOne", () => ({
    populate: async () => doctor,
  }));
  t.mock.method(Appointment, "findOne", (query) => {
    assert.equal(query._id, appointment._id.toString());
    assert.equal(query.doctor, doctor._id);
    return Promise.resolve(appointment);
  });

  const res = createResponse();
  await updateAppointmentStatus(
    {
      user: { id: "doctor-user-id" },
      params: { id: appointment._id.toString() },
      body: { status: "checked-in" },
    },
    res,
  );

  assert.equal(res.statusCode, 200);
  assert.equal(appointment.status, "checked-in");
});
