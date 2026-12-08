const assert = require("node:assert/strict");
const { test } = require("node:test");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { app } = require("../server");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const User = require("../models/User");

const JWT_SECRET = "task-three-test-secret";
const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);

const startApi = async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = JWT_SECRET;
  t.after(() => {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  return `http://127.0.0.1:${server.address().port}`;
};

const tokenFor = (role, id = new mongoose.Types.ObjectId().toString()) =>
  jwt.sign({ id, role }, JWT_SECRET, { subject: id, expiresIn: "1h" });

const request = async (baseUrl, path, { method = "GET", body, token } = {}) => {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  return { status: response.status, body: await response.json() };
};

const makeDoctor = (userId = new mongoose.Types.ObjectId()) => ({
  _id: new mongoose.Types.ObjectId(),
  user: { _id: userId, name: "Dr. Test" },
  specialty: "Cardiology",
  consultationFee: 500,
  active: true,
  isAvailable: true,
  async save() {},
});

const makeAppointment = (doctor, patientId, status = "booked") => ({
  _id: new mongoose.Types.ObjectId(),
  appointmentNo: "MS-API-TEST",
  patient: new mongoose.Types.ObjectId(patientId),
  doctor,
  date: futureDate,
  timeSlot: "09:30",
  visitType: "in-person",
  status,
  fee: 500,
  slotReserved: true,
  async save() {},
  async populate() {
    return this;
  },
});

test("POST /auth/register creates a patient account and issues a one-hour JWT", async (t) => {
  t.mock.method(User.prototype, "save", async function saveWithoutDatabase() {
    return this;
  });
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/auth/register", {
    method: "POST",
    body: {
      name: "Patient Example",
      email: "patient@example.com",
      password: "password123",
      phone: "+1 555 123 4567",
      role: "doctor",
    },
  });
  const claims = jwt.verify(result.body.token, JWT_SECRET);

  assert.equal(result.status, 201);
  assert.equal(result.body.success, true);
  assert.equal(result.body.user.role, "patient");
  assert.equal(result.body.user.phone, "+1 555 123 4567");
  assert.equal(result.body.user.password, undefined);
  assert.equal(claims.id, result.body.user.id);
  assert.equal(claims.role, "patient");
  assert.equal(claims.exp - claims.iat, 3600);
});

test("registration rejects an invalid phone before touching MongoDB", async (t) => {
  t.mock.method(User.prototype, "save", () => {
    assert.fail("Invalid phone input must not reach persistence.");
  });
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/auth/register", {
    method: "POST",
    body: {
      name: "Patient Example",
      email: "patient@example.com",
      password: "password123",
      phone: "not-a-phone",
    },
  });

  assert.equal(result.status, 400);
  assert.deepEqual(result.body, {
    success: false,
    message: "Enter a valid phone number.",
  });
});

test("POST /auth/login returns a safe user and rejects incorrect credentials", async (t) => {
  const user = new User({
    name: "Doctor Example",
    email: "doctor@example.com",
    phone: "9876543210",
    password: await bcrypt.hash("doctorpass123", 4),
    role: "doctor",
  });
  t.mock.method(User, "findOne", () => ({
    select: async () => user,
  }));
  const baseUrl = await startApi(t);

  const success = await request(baseUrl, "/api/v1/auth/login", {
    method: "POST",
    body: { email: "doctor@example.com", password: "doctorpass123" },
  });
  const failure = await request(baseUrl, "/api/v1/auth/login", {
    method: "POST",
    body: { email: "doctor@example.com", password: "incorrect-pass" },
  });

  assert.equal(success.status, 200);
  assert.equal(success.body.user.role, "doctor");
  assert.equal(success.body.user.password, undefined);
  assert.equal(jwt.verify(success.body.token, JWT_SECRET).role, "doctor");
  assert.equal(failure.status, 401);
  assert.equal(failure.body.success, false);
});

test("GET /doctors lists public available doctors", async (t) => {
  const doctor = makeDoctor();
  const query = {
    populate() {
      return this;
    },
    sort: async () => [doctor],
  };
  t.mock.method(Doctor, "find", (filter) => {
    assert.equal(filter.active, true);
    assert.deepEqual(filter.isAvailable, { $ne: false });
    return query;
  });
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/doctors");

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
  assert.equal(result.body.doctors[0].name, "Dr. Test");
  assert.equal(result.body.doctors[0].specialty, "Cardiology");
  assert.equal(result.body.doctors[0].isAvailable, true);
});

test("PATCH /doctors/:id toggles availability for the authenticated doctor", async (t) => {
  const userId = new mongoose.Types.ObjectId().toString();
  const doctor = makeDoctor(userId);
  t.mock.method(Doctor, "findOne", (filter) => {
    assert.equal(filter.user, userId);
    assert.equal(filter._id, doctor._id.toString());
    return doctor;
  });
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, `/api/v1/doctors/${doctor._id}`, {
    method: "PATCH",
    token: tokenFor("doctor", userId),
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.doctor.isAvailable, false);
  assert.equal(doctor.isAvailable, false);
});

test("POST /appointments validates and creates a patient booking", async (t) => {
  const patientId = new mongoose.Types.ObjectId().toString();
  const doctor = makeDoctor();
  t.mock.method(Doctor, "findOne", () => ({
    populate: async () => doctor,
  }));
  t.mock.method(Appointment, "exists", async () => null);
  t.mock.method(Appointment, "create", async (appointment) => ({
    ...appointment,
    _id: new mongoose.Types.ObjectId(),
  }));
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/appointments", {
    method: "POST",
    token: tokenFor("patient", patientId),
    body: {
      doctorId: doctor._id.toString(),
      date: futureDate,
      timeSlot: "09:30",
      visitType: "video",
    },
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.success, true);
  assert.equal(result.body.appointment.fee, 400);
  assert.equal(result.body.appointment.doctorName, "Dr. Test");
});

test("POST /appointments returns 400 for invalid fields before database access", async (t) => {
  t.mock.method(Doctor, "findOne", () => {
    assert.fail("Invalid appointment data must be rejected before DB access.");
  });
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/appointments", {
    method: "POST",
    token: tokenFor("patient"),
    body: {
      doctorId: "not-an-object-id",
      date: futureDate,
      timeSlot: "09:30",
      visitType: "video",
    },
  });

  assert.equal(result.status, 400);
  assert.equal(result.body.success, false);
});

test("GET /appointments/my scopes and sorts appointments for the token owner", async (t) => {
  const patientId = new mongoose.Types.ObjectId().toString();
  const appointment = makeAppointment(makeDoctor(), patientId);
  const query = {
    populate() {
      return this;
    },
    sort: async (sortOrder) => {
      assert.deepEqual(sortOrder, { createdAt: -1 });
      return [appointment];
    },
  };
  t.mock.method(Appointment, "find", (filter) => {
    assert.equal(filter.patient, patientId);
    return query;
  });
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/appointments/my", {
    token: tokenFor("patient", patientId),
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.appointments.length, 1);
  assert.equal(result.body.appointments[0].doctorSpecialty, "Cardiology");
});

test("GET /appointments/doctor returns patient details for the signed-in doctor's appointments", async (t) => {
  const doctorUserId = new mongoose.Types.ObjectId().toString();
  const patientId = new mongoose.Types.ObjectId().toString();
  const doctor = makeDoctor(doctorUserId);
  const appointment = makeAppointment(doctor, patientId);
  appointment.patient = {
    _id: new mongoose.Types.ObjectId(patientId),
    name: "Patient Example",
    email: "patient@example.com",
    phone: "9876543210",
  };
  const query = {
    populate(path, fields) {
      assert.equal(path, "patient");
      assert.equal(fields, "name email phone");
      return this;
    },
    sort: async (sortOrder) => {
      assert.deepEqual(sortOrder, { date: 1, timeSlot: 1 });
      return [appointment];
    },
  };
  t.mock.method(Doctor, "findOne", (filter) => {
    assert.equal(filter.user, doctorUserId);
    assert.equal(filter.active, true);
    return { populate: async () => doctor };
  });
  t.mock.method(Appointment, "find", (filter) => {
    assert.equal(filter.doctor, doctor._id);
    return query;
  });
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/appointments/doctor", {
    token: tokenFor("doctor", doctorUserId),
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.appointments.length, 1);
  assert.equal(result.body.appointments[0].patientName, "Patient Example");
  assert.equal(
    result.body.appointments[0].patientEmail,
    "patient@example.com",
  );
  assert.equal(result.body.appointments[0].appointmentNo, "MS-API-TEST");
});

test("PATCH /appointments/:id/cancel permits only the owner", async (t) => {
  const patientId = new mongoose.Types.ObjectId().toString();
  const appointment = makeAppointment(makeDoctor(), patientId);
  t.mock.method(Appointment, "findById", async (id) => {
    assert.equal(id, appointment._id.toString());
    return appointment;
  });
  const baseUrl = await startApi(t);

  const denied = await request(
    baseUrl,
    `/api/v1/appointments/${appointment._id}/cancel`,
    { method: "PATCH", token: tokenFor("patient") },
  );
  assert.equal(denied.status, 403);
  assert.equal(appointment.status, "booked");

  const cancelled = await request(
    baseUrl,
    `/api/v1/appointments/${appointment._id}/cancel`,
    { method: "PATCH", token: tokenFor("patient", patientId) },
  );
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.appointment.status, "cancelled");
  assert.equal(appointment.slotReserved, false);
});

test("PATCH /appointments/:id/status allows only the doctor's next transition", async (t) => {
  const doctorUserId = new mongoose.Types.ObjectId().toString();
  const doctor = makeDoctor(doctorUserId);
  const appointment = makeAppointment(
    doctor,
    new mongoose.Types.ObjectId().toString(),
  );
  t.mock.method(Doctor, "findOne", () => ({
    populate: async () => doctor,
  }));
  t.mock.method(Appointment, "findOne", () => Promise.resolve(appointment));
  const baseUrl = await startApi(t);

  const result = await request(
    baseUrl,
    `/api/v1/appointments/${appointment._id}/status`,
    {
      method: "PATCH",
      token: tokenFor("doctor", doctorUserId),
      body: { status: "checked-in" },
    },
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.appointment.status, "checked-in");

  const invalidTransition = await request(
    baseUrl,
    `/api/v1/appointments/${appointment._id}/status`,
    {
      method: "PATCH",
      token: tokenFor("doctor", doctorUserId),
      body: { status: "completed" },
    },
  );
  assert.equal(invalidTransition.status, 409);
});

test("admin appointment updates release cancelled slots", async (t) => {
  const appointment = makeAppointment(
    makeDoctor(),
    new mongoose.Types.ObjectId().toString(),
  );
  t.mock.method(Appointment, "findById", async (id) => {
    assert.equal(id, appointment._id.toString());
    return appointment;
  });
  const baseUrl = await startApi(t);

  const result = await request(
    baseUrl,
    `/api/v1/admin/appointments/${appointment._id}/status`,
    {
      method: "PATCH",
      token: tokenFor("admin"),
      body: { status: "cancelled" },
    },
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.appointment.status, "cancelled");
  assert.equal(result.body.appointment.slotReserved, false);
  assert.equal(appointment.slotReserved, false);
});

test("admin overview returns doctors, patients, appointment data, and totals", async (t) => {
  const doctor = makeDoctor();
  doctor.user.email = "doctor@example.com";
  const patient = {
    _id: new mongoose.Types.ObjectId(),
    name: "Patient Example",
    email: "patient@example.com",
    phone: "9876543210",
  };
  const appointment = makeAppointment(doctor, patient._id.toString());
  appointment.patient = patient;

  t.mock.method(Doctor, "find", () => ({
    populate(path, fields) {
      assert.equal(path, "user");
      assert.equal(fields, "name email");
      return this;
    },
    sort: async (sortOrder) => {
      assert.deepEqual(sortOrder, { createdAt: 1 });
      return [doctor];
    },
  }));
  t.mock.method(User, "find", (filter) => {
    assert.deepEqual(filter, { role: "patient" });
    return {
      select(fields) {
        assert.equal(fields, "name email phone createdAt");
        return this;
      },
      sort: async (sortOrder) => {
        assert.deepEqual(sortOrder, { createdAt: -1 });
        return [patient];
      },
    };
  });
  t.mock.method(Appointment, "find", () => ({
    populate(path, fields) {
      if (typeof path === "string") {
        assert.equal(path, "patient");
        assert.equal(fields, "name email phone");
      } else {
        assert.equal(path.path, "doctor");
      }
      return this;
    },
    sort: async (sortOrder) => {
      assert.deepEqual(sortOrder, { date: -1, timeSlot: 1 });
      return [appointment];
    },
  }));
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/admin/overview", {
    token: tokenFor("admin"),
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.stats.doctors, 1);
  assert.equal(result.body.stats.patients, 1);
  assert.equal(result.body.stats.appointments, 1);
  assert.equal(result.body.doctors[0].name, "Dr. Test");
  assert.equal(result.body.patients[0].email, "patient@example.com");
  assert.equal(result.body.appointments[0].appointmentNo, "MS-API-TEST");
});

test("admin routes reject non-admin users", async (t) => {
  const baseUrl = await startApi(t);

  const result = await request(baseUrl, "/api/v1/admin/overview", {
    token: tokenFor("patient"),
  });

  assert.equal(result.status, 403);
  assert.equal(result.body.success, false);
});

test("authorization, malformed JSON, unknown routes, and request logging are consistent", async (t) => {
  const logs = [];
  t.mock.method(console, "log", (entry) => logs.push(entry));
  const baseUrl = await startApi(t);

  const invalidToken = await request(
    baseUrl,
    "/api/v1/appointments/my",
    { token: "not-a-valid-token" },
  );
  assert.equal(invalidToken.status, 401);
  assert.equal(invalidToken.body.success, false);

  const wrongRole = await request(
    baseUrl,
    "/api/v1/doctors/000000000000000000000001",
    { method: "PATCH", token: tokenFor("patient") },
  );
  assert.equal(wrongRole.status, 403);

  const unknown = await request(baseUrl, "/not-a-route");
  assert.equal(unknown.status, 404);
  assert.deepEqual(unknown.body, {
    success: false,
    message: "Route not found.",
  });

  const malformedResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  const malformed = await malformedResponse.json();
  assert.equal(malformedResponse.status, 400);
  assert.equal(malformed.success, false);

  assert.ok(
    logs.some((entry) =>
      /^\[GET\] \[\/not-a-route\] \[404\] \[\d+(\.\d+)? ms\]$/.test(entry),
    ),
  );
});
